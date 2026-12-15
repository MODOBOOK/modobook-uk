// Cron endpoint: scans upcoming appointments and enqueues reminder emails
// for each practitioner's enabled reminder rules. Runs every 5 minutes.
// Idempotent via public.appointment_reminders_sent (unique on (appointment, rule)).
import { createFileRoute } from '@tanstack/react-router'
import { tryEnqueueAppEmail, formatBookingDateTime, getPractitionerBranding } from '@/lib/email/send.server'
import { describeCancellationRules } from '@/lib/policy'
import { groupVisits, visitEndTime } from '@/lib/visit-grouping'

export const Route = createFileRoute('/api/public/hooks/appointment-reminders')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await (await import('@/lib/cron-auth.server')).isAuthorizedCron(request))) {
          return new Response('Unauthorized', { status: 401 })
        }

        try {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
          const origin = process.env.PUBLIC_APP_URL || process.env.APP_URL || 'https://modobook.uk'

          // Load all enabled rules
          const { data: rules, error: rulesErr } = await supabaseAdmin
            .from('appointment_reminder_rules')
            .select('id, profile_id, hours_before, subject, intro, closing, enabled')
            .eq('enabled', true)
          if (rulesErr) throw rulesErr

          let enqueued = 0
          const nowMs = Date.now()
          const brandingCache = new Map<string, any>()

          for (const rule of (rules ?? []) as any[]) {

            // Window: appointments starting in [hours_before-5min, hours_before+5min]
            const targetMs = nowMs + rule.hours_before * 3600_000
            const windowStartMs = targetMs - 6 * 60_000
            const windowEndMs = targetMs + 6 * 60_000
            // Broad date filter (UTC dates covering both edges) — final match uses start_time.
            const startDate = new Date(windowStartMs).toISOString().slice(0, 10)
            const endDate = new Date(windowEndMs).toISOString().slice(0, 10)

            const { data: appts, error: apptErr } = await supabaseAdmin
              .from('appointments')
              .select('id, patient_name, patient_email, patient_phone, scheduled_date, start_time, end_time, manage_token, profile_id, status, treatments(name, timing_notes), practitioners(name), locations(name, address_line1, city, postcode), profiles(clinic_name, slug, cancellation_rules)')
              .eq('profile_id', rule.profile_id)
              .in('status', ['confirmed', 'pending'])
              .gte('scheduled_date', startDate)
              .lte('scheduled_date', endDate)

            if (apptErr) {
              console.error('[reminders] appt query failed', apptErr)
              continue
            }

            // Back-to-back treatments for one patient are one visit: a single
            // reminder goes out, timed on and quoting the first start time.
            for (const visit of groupVisits((appts ?? []) as any[])) {
              const a = visit[0] as any
              const markSent = () =>
                supabaseAdmin
                  .from('appointment_reminders_sent')
                  .upsert(
                    visit.map((v: any) => ({ appointment_id: v.id, rule_id: rule.id })),
                    { onConflict: 'appointment_id,rule_id', ignoreDuplicates: true },
                  )
                  .then(() => {}, () => {})
              const treatmentNames = Array.from(
                new Set(visit.map((v: any) => v.treatments?.name?.trim()).filter(Boolean)),
              ).join(', ')
              const practitionerNames = Array.from(
                new Set(visit.map((v: any) => v.practitioners?.name?.trim()).filter(Boolean)),
              ).join(', ')
              // Precise time check
              const hm0 = String(a.start_time ?? '').slice(0, 5)
              const asUtc0 = new Date(`${a.scheduled_date}T${hm0}:00Z`).getTime()
              const lh0 = Number(
                new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' })
                  .format(new Date(asUtc0)),
              )
              const apptMs = asUtc0 - (((lh0 - new Date(asUtc0).getUTCHours()) + 24) % 24) * 3600_000
              if (Number.isNaN(apptMs) || apptMs < windowStartMs || apptMs > windowEndMs) continue

              // Skip if already sent
              const { data: already } = await supabaseAdmin
                .from('appointment_reminders_sent')
                .select('appointment_id')
                .eq('appointment_id', a.id)
                .eq('rule_id', rule.id)
                .maybeSingle()
              if (already) continue

              let branding = brandingCache.get(a.profile_id)
              if (!branding) {
                branding = await getPractitionerBranding(a.profile_id)
                brandingCache.set(a.profile_id, branding)
              }

              const manageUrl = a.manage_token && a.profiles?.slug
                ? `${origin}/m/${a.profiles.slug}/manage/${a.manage_token}`
                : undefined
              const loc = a.locations
              const location = loc ? [loc.name, loc.address_line1, loc.city, loc.postcode].filter(Boolean).join(', ') : ''
              const directionsUrl = location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}` : undefined
              const visitEnd = visitEndTime(visit) || a.end_time
              const durationMinutes = Math.max(0, clockMinutes(visitEnd) - clockMinutes(a.start_time))
              const duration = durationMinutes >= 60 && durationMinutes % 60 === 0
                ? `${durationMinutes / 60} ${durationMinutes === 60 ? 'hour' : 'hours'}`
                : `${durationMinutes} minutes`
              const cancellationPolicy = describeCancellationRules(Array.isArray(a.profiles?.cancellation_rules) ? a.profiles.cancellation_rules : []).join('. ') || undefined
              const calendarLinks = buildReminderCalendarLinks({ date: a.scheduled_date, startTime: a.start_time, endTime: visitEnd, title: `${treatmentNames || 'Appointment'} at ${a.profiles?.clinic_name ?? branding.clinicName}`, location, manageUrl })

              // Texts are handled separately below, on the clinic's own SMS timings.


              if (!a.patient_email) {
                await markSent()
                continue
              }

              const res = await tryEnqueueAppEmail({
                templateName: 'appointment-reminder',
                recipientEmail: a.patient_email,
                messageId: `reminder-${a.id}-${rule.id}`,
                templateData: {
                  profileId: a.profile_id,
                  patientName: (a.patient_name ?? '').split(' ')[0] || 'there',
                  clinicName: a.profiles?.clinic_name ?? branding.clinicName,
                  treatmentName: treatmentNames || 'your treatment',
                  practitionerName: practitionerNames || undefined,
                  locationName: loc?.name ?? loc?.city ?? undefined,
                  locationAddress: loc ? [loc.address_line1, loc.city, loc.postcode].filter(Boolean).join(', ') : undefined,
                  duration,
                  preparationNotes: Array.from(new Set(visit.map((v: any) => v.treatments?.timing_notes?.trim()).filter(Boolean))).join('\n') || undefined,
                  cancellationPolicy,
                  directionsUrl,
                  calendarGoogleUrl: calendarLinks.google,
                  calendarOutlookUrl: calendarLinks.outlook,
                  clinicImageUrl: branding.clinicImageUrl,
                  websiteUrl: branding.websiteUrl,
                  instagramUrl: normaliseInstagramUrl(branding.instagramUrl),
                  dateTime: formatBookingDateTime(a.scheduled_date, a.start_time),
                  hoursBefore: rule.hours_before,
                  manageUrl,
                  logoUrl: branding.logoUrl,
                  brandColor: branding.brandColor,
                  // Rule-specific overrides win over per-template customization
                  subjectOverride: rule.subject || undefined,
                  introOverride: rule.intro || undefined,
                  closingOverride: rule.closing || undefined,
                },
              })

              if (res.ok || res.skipped) {
                await markSent()
                if (res.ok) enqueued++
              }
            }
          }

          // ---------------------------------------------------------------
          // Text messages — sent on each clinic's own SMS timings, which are
          // independent of the email reminder rules above. Idempotent via the
          // message key, so re-runs never double-text.
          // ---------------------------------------------------------------
          let texted = 0
          try {
            const { sendWhatsApp, smsMessage } = await import('@/lib/whatsapp/send.server')
            const { parseSmsTimings } = await import('@/lib/whatsapp/templates')

            const { data: smsClinics } = await supabaseAdmin
              .from('profiles')
              .select('id, slug, clinic_name, sms_timings')
              .eq('whatsapp_reminders_enabled', true)

            const apptSelect =
              'id, patient_name, patient_email, patient_phone, scheduled_date, start_time, end_time, created_at, manage_token, profile_id, status, treatments(name), practitioners(name), locations(name, address_line1, city, postcode), profiles(clinic_name, slug)'

            // One text per visit: the first appointment supplies the time, and
            // every treatment in the visit is named.
            const ctxFor = (visit: any[], hoursBefore?: number) => {
              const a = visit[0]
              const loc = a.locations
              return {
                patientName: a.patient_name,
                clinicName: a.profiles?.clinic_name,
                treatmentName:
                  Array.from(new Set(visit.map((v) => v.treatments?.name?.trim()).filter(Boolean))).join(', ') ||
                  undefined,
                dateTime: formatBookingDateTime(a.scheduled_date, a.start_time),
                locationName: loc?.name ?? loc?.city ?? undefined,
                locationAddress: loc
                  ? [loc.address_line1, loc.city, loc.postcode].filter(Boolean).join(', ')
                  : undefined,
                practitionerName:
                  Array.from(new Set(visit.map((v) => v.practitioners?.name?.trim()).filter(Boolean))).join(', ') ||
                  undefined,
                manageUrl:
                  a.manage_token && a.profiles?.slug
                    ? `${origin}/m/${a.profiles.slug}/manage/${a.manage_token}`
                    : undefined,
                hoursBefore,
              }
            }

            for (const clinicRaw of smsClinics ?? []) {
              const clinic = clinicRaw as any
              const timings = parseSmsTimings(clinic.sms_timings)

              // Delayed booking confirmations
              if (timings.confirmationDelayMinutes > 0) {
                const targetMs = nowMs - timings.confirmationDelayMinutes * 60_000
                const { data: fresh } = await supabaseAdmin
                  .from('appointments')
                  .select(apptSelect)
                  .eq('profile_id', clinic.id)
                  // Confirmed only: pending bookings are unfinished payments
                  // (patient left at the payment step) and must not be texted.
                  .eq('status', 'confirmed')
                  .gte('created_at', new Date(targetMs - 6 * 60_000).toISOString())
                  .lte('created_at', new Date(targetMs + 6 * 60_000).toISOString())
                for (const visit of groupVisits((fresh ?? []) as any[])) {
                  const a = visit[0] as any
                  const r = await sendWhatsApp({
                    profileId: a.profile_id,
                    appointmentId: a.id,
                    kind: 'booking-confirmation',
                    toPhone: a.patient_phone,
                    messageKey: `wa-confirm-${a.id}`,
                    ...smsMessage('booking-confirmation', ctxFor(visit)),
                  })
                  if (r.ok && !r.skipped) texted++
                }
              }

              // Reminders, one per configured lead time
              for (const hours of timings.reminderHoursBefore) {
                const targetMs = nowMs + hours * 3600_000
                const winStart = targetMs - 6 * 60_000
                const winEnd = targetMs + 6 * 60_000
                const { data: appts } = await supabaseAdmin
                  .from('appointments')
                  .select(apptSelect)
                  .eq('profile_id', clinic.id)
                  .eq('status', 'confirmed')
                  .gte('scheduled_date', new Date(winStart).toISOString().slice(0, 10))
                  .lte('scheduled_date', new Date(winEnd).toISOString().slice(0, 10))
                for (const visit of groupVisits((appts ?? []) as any[])) {
                  const a = visit[0] as any
                  // start_time is "HH:MM:SS" (or "HH:MM") in UK local time.
                  const hm = String(a.start_time ?? '').slice(0, 5)
                  const asUtc = new Date(`${a.scheduled_date}T${hm}:00Z`).getTime()
                  const londonHour = Number(
                    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' })
                      .format(new Date(asUtc)),
                  )
                  const offsetH = ((londonHour - new Date(asUtc).getUTCHours()) + 24) % 24
                  const apptMs = asUtc - offsetH * 3600_000
                  if (Number.isNaN(apptMs) || apptMs < winStart || apptMs > winEnd) continue
                  const r = await sendWhatsApp({
                    profileId: a.profile_id,
                    appointmentId: a.id,
                    kind: 'appointment-reminder',
                    toPhone: a.patient_phone,
                    messageKey: `wa-reminder-${a.id}-h${hours}`,
                    ...smsMessage('appointment-reminder', ctxFor(visit, hours)),
                  })
                  if (r.ok && !r.skipped) texted++
                }
              }
            }
          } catch (e) {
            console.error('[reminders] sms pass failed', e)
          }

          return Response.json({ ok: true, enqueued, texted, rules: rules?.length ?? 0 })

        } catch (e) {
          console.error('[reminders] failed', e)
          return new Response(JSON.stringify({ ok: false, error: 'internal error' }), {
            status: 500, headers: { 'Content-Type': 'application/json' },
          })
        }
      },
    },
  },
})

function clockMinutes(value?: string | null) {
  const [hours, minutes] = String(value || '').split(':').map(Number)
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0)
}

function calendarStamp(date: string, time: string) {
  const [hours = '00', minutes = '00'] = String(time).split(':')
  return `${date.replaceAll('-', '')}T${hours.padStart(2, '0')}${minutes.padStart(2, '0')}00`
}

function buildReminderCalendarLinks(input: { date: string; startTime: string; endTime?: string | null; title: string; location: string; manageUrl?: string }) {
  const endTime = input.endTime || input.startTime
  const google = new URL('https://calendar.google.com/calendar/render')
  google.searchParams.set('action', 'TEMPLATE')
  google.searchParams.set('text', input.title)
  google.searchParams.set('dates', `${calendarStamp(input.date, input.startTime)}/${calendarStamp(input.date, endTime)}`)
  google.searchParams.set('ctz', 'Europe/London')
  if (input.location) google.searchParams.set('location', input.location)
  if (input.manageUrl) google.searchParams.set('details', `Manage your appointment: ${input.manageUrl}`)
  const outlook = new URL('https://outlook.live.com/calendar/0/deeplink/compose')
  outlook.searchParams.set('path', '/calendar/action/compose')
  outlook.searchParams.set('rru', 'addevent')
  outlook.searchParams.set('subject', input.title)
  outlook.searchParams.set('startdt', `${input.date}T${input.startTime}`)
  outlook.searchParams.set('enddt', `${input.date}T${endTime}`)
  if (input.location) outlook.searchParams.set('location', input.location)
  return { google: google.toString(), outlook: outlook.toString() }
}

function normaliseInstagramUrl(value?: string | null) {
  const trimmed = value?.trim()
  return trimmed ? (trimmed.startsWith('http') ? trimmed : `https://instagram.com/${trimmed.replace(/^@/, '')}`) : undefined
}

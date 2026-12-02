import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

const targetSchema = z.object({
  email: z.string().email().max(254).optional(),
  profileId: z.string().uuid().optional(),
}).strict()

/** Hourly fallback for missed Stripe events, including accounts still accessible.
 * Authenticated only by the private x-cron-secret, never a public API key.
 */
export const Route = createFileRoute('/api/public/hooks/billing-reconcile')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await (await import('@/lib/cron-auth.server')).isAuthorizedCron(request))) {
          return new Response('Unauthorized', { status: 401 })
        }
        const text = await request.text()
        let target: z.infer<typeof targetSchema>
        try {
          target = targetSchema.parse(text.trim() ? JSON.parse(text) : {})
        } catch {
          return new Response('Invalid request', { status: 400 })
        }
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
        const { reconcileSubscriptionFromStripe } = await import('@/lib/billing-reconcile.server')
        if (target.email || target.profileId) {
          const q = supabaseAdmin.from('profiles').select('id, email')
          const { data: profile, error } = target.profileId
            ? await q.eq('id', target.profileId).maybeSingle()
            : await q.eq('email', target.email ?? '').maybeSingle()
          if (error) return new Response('internal error', { status: 500 })
          if (!profile) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
          const synced = await reconcileSubscriptionFromStripe(supabaseAdmin, profile.id, profile.email)
          return Response.json({ ok: synced, checked: 1, synced: synced ? 1 : 0 })
        }
        let checked = 0
        let synced = 0
        const pageSize = 100
        for (let offset = 0; ; offset += pageSize) {
          const { data: profiles, error } = await supabaseAdmin.from('profiles')
            .select('id, email').order('id').range(offset, offset + pageSize - 1)
          if (error) return new Response('internal error', { status: 500 })
          for (const profile of profiles ?? []) {
            checked++
            if (await reconcileSubscriptionFromStripe(supabaseAdmin, profile.id, profile.email)) synced++
          }
          if ((profiles ?? []).length < pageSize) break
        }
        return Response.json({ ok: true, checked, synced })
      },
    },
  },
})

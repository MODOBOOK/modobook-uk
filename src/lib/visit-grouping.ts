// Groups a patient's back-to-back appointments on one day into a single
// "visit", so reminders and confirmations go out once and quote the first
// start time rather than one message per treatment.

export interface VisitAppointment {
  id: string
  patient_email?: string | null
  patient_phone?: string | null
  patient_name?: string | null
  scheduled_date: string
  start_time: string
  end_time?: string | null
}

function minutesOf(value?: string | null) {
  const [h, m] = String(value ?? '').split(':').map(Number)
  return (Number.isFinite(h) ? (h as number) : 0) * 60 + (Number.isFinite(m) ? (m as number) : 0)
}

function patientKey(a: VisitAppointment) {
  const email = (a.patient_email ?? '').trim().toLowerCase()
  if (email) return `e:${email}`
  const phone = (a.patient_phone ?? '').replace(/\D/g, '')
  if (phone) return `p:${phone}`
  const name = (a.patient_name ?? '').trim().toLowerCase()
  // No way to tell who this is: never merge it with anything else.
  return name ? `n:${name}` : `id:${a.id}`
}

/**
 * Returns visits, each sorted by start time (so `visit[0]` is the arrival
 * time). Appointments for the same patient and date join one visit while each
 * starts no later than `maxGapMinutes` after the previous one ends; a later,
 * separate appointment the same day stays its own visit.
 */
export function groupVisits<T extends VisitAppointment>(appts: T[], maxGapMinutes = 30): T[][] {
  const byPatientDay = new Map<string, T[]>()
  for (const a of appts) {
    const key = `${patientKey(a)}|${a.scheduled_date}`
    const list = byPatientDay.get(key)
    if (list) list.push(a)
    else byPatientDay.set(key, [a])
  }
  const visits: T[][] = []
  for (const list of byPatientDay.values()) {
    list.sort((x, y) => minutesOf(x.start_time) - minutesOf(y.start_time))
    let current: T[] = []
    let latestEnd = 0
    for (const a of list) {
      const start = minutesOf(a.start_time)
      const end = Math.max(start, minutesOf(a.end_time ?? a.start_time))
      if (current.length > 0 && start <= latestEnd + maxGapMinutes) {
        current.push(a)
        latestEnd = Math.max(latestEnd, end)
      } else {
        if (current.length > 0) visits.push(current)
        current = [a]
        latestEnd = end
      }
    }
    if (current.length > 0) visits.push(current)
  }
  return visits
}

/** Latest finish time ("HH:MM[:SS]") across a visit. */
export function visitEndTime(visit: VisitAppointment[]) {
  let best = ''
  let bestMin = -1
  for (const a of visit) {
    const t = String(a.end_time ?? a.start_time)
    const m = minutesOf(t)
    if (m > bestMin) { bestMin = m; best = t }
  }
  return best
}

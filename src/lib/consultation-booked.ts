// Works out which booked treatments a consultation's "Products used" list
// should start from, and turns each one into a product entry.

export type BookedAppointment = {
  id: string;
  scheduled_date: string;
  start_time: string | null;
  treatment_name_snapshot: string | null;
  treatment_price_snapshot: number | string | null;
  /** What the booking charges after any discount; falls back to the treatment price. */
  total_amount?: number | string | null;
  amount_paid_cents?: number | null;
  amount_refunded_cents?: number | null;
  payment_status?: string | null;
};

export type BookedBasis = "today" | "consultation_day" | "upcoming" | "previous";

export type BookedItem = {
  appointment_id: string;
  name: string;
  price: string | null;
  /** Pence the booking charges, and pence already paid for it (refunds taken off). */
  charge_cents?: number;
  paid_cents?: number;
};

export type BookedVisit = { date: string; basis: BookedBasis; items: BookedItem[] };

export type BookedProduct = {
  appointment_id: string;
  treatment: string;
  quantity: string;
  category?: string;
  price?: string;
};

const day = (value: string) => String(value).slice(0, 10);

/** The patient's visit to load: today's, else the consultation day's, else the next one, else the last one. */
export function pickBookedVisit(
  appointments: BookedAppointment[],
  consultationDay: string,
  today: string,
): BookedVisit | null {
  const named = appointments.filter((a) => (a.treatment_name_snapshot ?? "").trim());
  if (!named.length) return null;
  const days = Array.from(new Set(named.map((a) => day(a.scheduled_date)))).sort();
  let chosen: { date: string; basis: BookedBasis } | null = null;
  if (days.includes(today)) chosen = { date: today, basis: "today" };
  else if (days.includes(consultationDay)) chosen = { date: consultationDay, basis: "consultation_day" };
  else {
    const next = days.find((d) => d > today);
    const last = days.filter((d) => d < today).pop();
    if (next) chosen = { date: next, basis: "upcoming" };
    else if (last) chosen = { date: last, basis: "previous" };
  }
  if (!chosen) return null;
  const date = chosen.date;
  const items = named
    .filter((a) => day(a.scheduled_date) === date)
    .sort((a, b) => String(a.start_time ?? "").localeCompare(String(b.start_time ?? "")))
    .map((a) => {
      const price = Number(a.treatment_price_snapshot);
      const total = a.total_amount != null && Number.isFinite(Number(a.total_amount)) ? Number(a.total_amount) : null;
      const charge = Math.max(0, Math.round((total ?? (Number.isFinite(price) ? price : 0)) * 100));
      const net = Math.max(0, Number(a.amount_paid_cents ?? 0) - Number(a.amount_refunded_cents ?? 0));
      // A booking marked paid owes nothing, even if the pence were never recorded.
      const paid = a.payment_status === "paid" ? Math.max(net, charge) : net;
      return {
        appointment_id: a.id,
        name: (a.treatment_name_snapshot ?? "").trim(),
        price: a.treatment_price_snapshot != null && Number.isFinite(price) ? price.toFixed(2) : null,
        charge_cents: charge,
        paid_cents: paid,
      };
    });
  return { date, basis: chosen.basis, items };
}

/** Only a booking for today or the consultation's own day is filled in without asking. */
export function loadsAutomatically(basis: BookedBasis) {
  return basis === "today" || basis === "consultation_day";
}

const CATEGORY_RULES: [string, RegExp][] = [
  ["polynucleotides", /polynucleotide|plinest|ameela|nucleofill|\bpn\b|pdrn/],
  ["skin-boosters", /skin ?booster|profhilo|seventy ?hyal|sunekos|jalupro|bio.?remodel|skinvive/],
  ["bio-stimulators", /sculptra|radiesse|ellans|lanluma|bio.?stimul|julaine|harmonyca/],
  ["fat-dissolving", /fat.?dissolv|aqualyx|lemon bottle|desoface|desobody/],
  ["chemical-peels", /peel/],
  ["microneedling", /micro.?needl|skinpen|dermapen/],
  ["prp-prf", /\bprp\b|\bprf\b|vampire/],
  ["threads", /thread/],
  ["anti-wrinkle", /botox|toxin|anti.?wrinkle|\btox\b|\bareas?\b|masseter|hyperhidrosis|lip flip|nefertiti|relfydess|alluzience|azzalure|bocouture|letybo|nuceiva|dysport|frown|crow|forehead|bunny|gummy|sweat/],
  ["dermal-fillers", /filler|\blips?\b|cheek|chin|jaw|tear trough|nasolabial|marionette|temple|\bnose\b|\d\s?ml\b/],
];

/** Best guess at the treatment type from the clinic's own treatment name; undefined when unsure. */
export function guessProductCategory(name: string): string | undefined {
  const text = name.toLowerCase();
  if (/review|consultation|follow.?up/.test(text)) return undefined;
  return CATEGORY_RULES.find(([, pattern]) => pattern.test(text))?.[0];
}

export function bookedToProduct(item: BookedItem): BookedProduct {
  const category = guessProductCategory(item.name);
  return {
    appointment_id: item.appointment_id,
    treatment: item.name,
    quantity: "1",
    ...(category ? { category } : {}),
    ...(item.price != null ? { price: item.price } : {}),
  };
}

/** Booked treatments that are not in the list yet. */
export function bookedNotLogged(items: BookedItem[], products: { appointment_id?: string }[]) {
  return items.filter((i) => !products.some((p) => p.appointment_id === i.appointment_id));
}

export type BookedPayment = { booked_cents: number; paid_cents: number; due_cents: number };

/** What the booked visit costs, what has been paid towards it and what is still owed. */
export function bookedPayment(items: BookedItem[]): BookedPayment {
  const booked = items.reduce((sum, i) => sum + (i.charge_cents ?? Math.round(Number(i.price ?? 0) * 100)), 0);
  const paid = items.reduce((sum, i) => sum + (i.paid_cents ?? 0), 0);
  return { booked_cents: booked, paid_cents: paid, due_cents: Math.max(0, booked - paid) };
}

export type BookedInvoiceLine = { description: string; qty: number; unitPrice: number };

/** Invoice lines for the booked visit: each treatment, less anything already paid, so the total is the balance owed. */
export function bookedInvoiceLines(items: BookedItem[]): BookedInvoiceLine[] {
  const lines: BookedInvoiceLine[] = items.map((i) => ({
    description: i.name,
    qty: 1,
    unitPrice: (i.charge_cents ?? Math.round(Number(i.price ?? 0) * 100)) / 100,
  }));
  const { booked_cents, paid_cents } = bookedPayment(items);
  const credit = Math.min(paid_cents, booked_cents);
  if (credit > 0) lines.push({ description: "Already paid", qty: 1, unitPrice: -credit / 100 });
  return lines;
}

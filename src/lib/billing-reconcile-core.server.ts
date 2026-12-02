// Injectable orchestration keeps Stripe/database reconciliation independently testable.
const LIVE_STATUSES = ["active", "trialing", "past_due", "unpaid", "incomplete"];
const iso = (seconds: number | null | undefined) => seconds ? new Date(seconds * 1000).toISOString() : null;

export function invoiceSubscriptionId(invoice: any): string | null {
  const sub = invoice.parent?.subscription_details?.subscription ?? invoice.subscription;
  return typeof sub === "string" ? sub : sub?.id ?? null;
}

export async function reconcileBilling(stripe: any, db: any, profileId: string, email?: string | null): Promise<boolean> {
  const { data: row, error } = await db.from("practitioner_subscriptions")
    .select("id, stripe_customer_id, stripe_subscription_id, status").eq("profile_id", profileId).maybeSingle();
  if (error) throw error;
  const customerIds = new Set<string>();
  if (row?.stripe_customer_id) customerIds.add(row.stripe_customer_id);
  let stored: any = null;
  if (row?.stripe_subscription_id) {
    stored = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
    const owner = typeof stored.customer === "string" ? stored.customer : stored.customer?.id;
    if (row.stripe_customer_id && owner !== row.stripe_customer_id) throw new Error("Billing customer mismatch");
    if (owner) customerIds.add(owner);
  }
  if (!stored) {
    try {
      const found = await stripe.customers.search({ query: `metadata['profile_id']:'${profileId}'`, limit: 100 });
      for (const c of found.data) customerIds.add(c.id);
    } catch { /* Email lookup remains available when Stripe search is unavailable. */ }
    if (email) {
      const found = await stripe.customers.list({ email, limit: 100 });
      for (const c of found.data) customerIds.add(c.id);
    }
  }
  let synced = false;
  for (const customerId of customerIds) {
    const subscriptions: any[] = [];
    for await (const sub of stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 })) {
      // An email match alone must never attach another clinic's subscription.
      if (sub.id === row?.stripe_subscription_id ||
          (sub.metadata?.kind === "platform_subscription" && sub.metadata?.profile_id === profileId)) subscriptions.push(sub);
    }
    if (stored && !subscriptions.some(s => s.id === stored.id) &&
        (typeof stored.customer === "string" ? stored.customer : stored.customer?.id) === customerId) subscriptions.push(stored);
    const selected = subscriptions.find(s => LIVE_STATUSES.includes(s.status)) ??
      subscriptions.find(s => s.id === row?.stripe_subscription_id);
    if (!selected) continue;

    // Sync invoices before status: an active replacement must not bypass old arrears.
    const ids = new Set(subscriptions.map(s => s.id));
    for await (const inv of stripe.invoices.list({ customer: customerId, limit: 100 })) {
      if (!ids.has(invoiceSubscriptionId(inv))) continue;
      const failed = inv.amount_remaining > 0 && inv.status !== "paid" && inv.attempt_count > 0;
      const { error: invoiceError } = await db.from("platform_invoices").upsert({
        profile_id: profileId, stripe_invoice_id: inv.id, stripe_customer_id: customerId,
        stripe_subscription_id: invoiceSubscriptionId(inv), number: inv.number ?? null,
        status: inv.status ?? "open", currency: inv.currency ?? "gbp",
        amount_due_cents: inv.amount_due ?? 0, amount_paid_cents: inv.amount_paid ?? 0,
        amount_remaining_cents: inv.amount_remaining ?? 0, attempt_count: inv.attempt_count ?? 0,
        hosted_invoice_url: inv.hosted_invoice_url ?? null, invoice_pdf: inv.invoice_pdf ?? null,
        period_start: iso(inv.period_start), period_end: iso(inv.period_end), due_date: iso(inv.due_date),
        paid_at: iso(inv.status_transitions?.paid_at),
        // Stripe's invoice does not expose the first failed-attempt time. Use
        // finalization as a conservative fallback; the database preserves any
        // previously recorded first failure across retries and reconciliation.
        payment_failed_at: failed ? iso(inv.status_transitions?.finalized_at ?? inv.created) : null,
        last_payment_error: failed ? "Payment failed" : null,
      }, { onConflict: "stripe_invoice_id" });
      if (invoiceError) throw invoiceError;
    }
    const patch = {
      stripe_customer_id: customerId, stripe_subscription_id: selected.id, status: selected.status,
      cancel_at_period_end: selected.cancel_at_period_end,
      current_period_end: iso(selected.current_period_end ?? selected.items.data[0]?.current_period_end),
      trial_end: iso(selected.trial_end),
      stripe_addon_items: selected.items.data.map((item: any) => ({ id: item.id, price: item.price?.id, quantity: item.quantity })),
    };
    const result = row?.id
      ? await db.from("practitioner_subscriptions").update(patch).eq("id", row.id).eq("profile_id", profileId)
      : await db.from("practitioner_subscriptions").insert({ profile_id: profileId, ...patch });
    if (result.error) throw result.error;
    synced = true;
    break;
  }
  return synced;
}
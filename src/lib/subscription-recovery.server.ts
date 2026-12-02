import type Stripe from "stripe";

/** Only a designated, paid recovery invoice can replace a renewal's saved card. */
export async function syncRecoveryPaymentMethod(stripe: Stripe, customerId: string) {
  const subscriptions = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 });
  for (const sub of subscriptions.data) {
    const invoiceId = sub.metadata['recovery_invoice_id'];
    if (!invoiceId || !["trialing", "active", "past_due", "unpaid"].includes(sub.status)) continue;
    const invoice = await stripe.invoices.retrieve(invoiceId, { expand: ["payment_intent"] });
    const owner = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
    if (owner !== customerId || invoice.status !== "paid" || invoice.amount_remaining !== 0 || invoice.amount_paid <= 0) continue;
    // This helper uses the stable Stripe client, where invoices expose payment_intent.
    const intent = (invoice as unknown as { payment_intent?: string | Stripe.PaymentIntent | null }).payment_intent;
    const payment = typeof intent === "string" ? await stripe.paymentIntents.retrieve(intent) : intent;
    const paymentCustomer = typeof payment?.customer === "string" ? payment.customer : payment?.customer?.id;
    const method = typeof payment?.payment_method === "string" ? payment.payment_method : payment?.payment_method?.id;
    if (!method || paymentCustomer !== customerId || payment?.status !== "succeeded") continue;
    const existing = typeof sub.default_payment_method === "string" ? sub.default_payment_method : sub.default_payment_method?.id;
    if (existing === method) continue;
    await stripe.customers.update(customerId, { invoice_settings: { default_payment_method: method } });
    await stripe.subscriptions.update(sub.id, { default_payment_method: method });
  }
}
import { createFileRoute } from "@tanstack/react-router";
import Stripe from "stripe";

function getWebhookSecrets() {
  return [
    process.env.STRIPE_WEBHOOK_SECRET,
    process.env.STRIPE_CONNECTED_WEBHOOK_SECRET,
    process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
  ].filter((secret): secret is string => Boolean(secret));
}

async function parseStripeWebhook(params: {
  stripe: Stripe;
  rawBody: string;
  signature: string;
  secrets: string[];
}) {
  // Peek at the payload to decide which parser Stripe expects. v2 core events
  // (Workbench "Event destinations") include `"type":"v2.core..."` and MUST be
  // parsed with parseEventNotificationAsync; classic events use constructEventAsync.
  let isV2 = false;
  try {
    const preview = JSON.parse(params.rawBody) as { type?: string };
    isV2 = typeof preview.type === "string" && preview.type.startsWith("v2.");
  } catch {
    // fall through — treat as classic
  }

  let lastError: unknown;
  for (const secret of params.secrets) {
    try {
      if (isV2) {
        return {
          kind: "notification" as const,
          event: await params.stripe.parseEventNotificationAsync(
            params.rawBody,
            params.signature,
            secret,
          ),
        };
      }
      return {
        kind: "classic" as const,
        event: await params.stripe.webhooks.constructEventAsync(
          params.rawBody,
          params.signature,
          secret,
        ),
      };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("invalid signature");
}

/**
 * Stripe removed the flat `invoice.subscription` field in recent API versions;
 * the subscription now hangs off `parent.subscription_details` (or the line
 * items). Membership credits silently stopped landing when only the old field
 * was read, so check every shape.
 */
function invoiceSubscriptionId(inv: unknown): string | null {
  const asId = (v: unknown): string | null =>
    typeof v === "string" ? v : (v as { id?: string } | null)?.id ?? null;
  const i = inv as {
    subscription?: unknown;
    parent?: { subscription_details?: { subscription?: unknown } | null } | null;
    lines?: { data?: Array<{ subscription?: unknown; parent?: { subscription_item_details?: { subscription?: unknown } | null } | null }> };
  };
  return (
    asId(i.subscription) ??
    asId(i.parent?.subscription_details?.subscription) ??
    asId(i.lines?.data?.[0]?.subscription) ??
    asId(i.lines?.data?.[0]?.parent?.subscription_item_details?.subscription)
  );
}

export const Route = createFileRoute("/api/public/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secrets = getWebhookSecrets();
        if (secrets.length === 0) return new Response("Webhook secret not configured", { status: 500 });

        const signature = request.headers.get("stripe-signature");
        if (!signature) return new Response("Missing signature", { status: 400 });

        const rawBody = await request.text();
        // Stripe's JSON formatting is not stable (it may emit either
        // `"livemode":true` or `"livemode": true`). Parse the envelope
        // instead of doing an exact substring match; the old check caused
        // live PaymentIntents to be retrieved with the test key, so card-on-
        // file persistence failed even though the payment itself succeeded.
        let isLiveEvent = false;
        try {
          const envelope = JSON.parse(rawBody) as { livemode?: boolean };
          isLiveEvent = envelope.livemode === true;
        } catch {
          return new Response("Invalid webhook payload", { status: 400 });
        }
        const key = isLiveEvent
          ? process.env.STRIPE_LIVE_API_KEY ||
            process.env.STRIPE_SECRET_KEY ||
            process.env.STRIPE_PLATFORM_SECRET_KEY
          : process.env.STRIPE_TEST_API_KEY ||
            process.env.STRIPE_SECRET_KEY ||
            process.env.STRIPE_PLATFORM_SECRET_KEY;
        if (!key) return new Response("Stripe key not configured", { status: 500 });

        const stripe = new Stripe(key, { apiVersion: "2026-06-24.dahlia", typescript: true });

        let parsed: Awaited<ReturnType<typeof parseStripeWebhook>>;
        try {
          parsed = await parseStripeWebhook({ stripe, rawBody, signature, secrets });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "invalid signature";
          return new Response(`Webhook signature verification failed: ${msg}`, { status: 400 });
        }

        if (parsed.kind === "notification") {
          // Stripe Workbench's new Event Destinations send v2.core.event notifications.
          // They are account/status updates, not Checkout payment confirmations, so
          // acknowledge them to stop retries while classic checkout webhooks below
          // continue to update appointments after payment.
          return new Response("ok", { status: 200 });
        }

        const event = parsed.event;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const connectedAccountId = (event as unknown as { account?: string }).account ?? null;

        // Collect appointment IDs paid by this Stripe event so we can send
        // branded booking-confirmation emails once the money's in.
        const paidAppointmentIds: string[] = [];

        try {
          switch (event.type) {
            case "checkout.session.completed":
            case "checkout.session.async_payment_succeeded": {
              const session = event.data.object as Stripe.Checkout.Session;
              const metadata = session.metadata ?? {};

              // Membership signup: the patient subscribed to a clinic's plan.
              // Upsert the membership row and attach the subscription id — the
              // first credit lands via invoice.paid below.
              if (session.mode === "subscription" && metadata.kind === "membership") {
                const subscriptionId = typeof session.subscription === "string"
                  ? session.subscription
                  : session.subscription?.id ?? null;
                const customerId = typeof session.customer === "string"
                  ? session.customer
                  : session.customer?.id ?? null;
                if (metadata.plan_id && metadata.profile_id && metadata.patient_user_id) {
                  const details = (session as { customer_details?: { email?: string | null; name?: string | null } | null })
                    .customer_details;
                  const patch = {
                    patient_email: details?.email ?? null,
                    patient_name: details?.name ?? null,
                    status: "active",
                    stripe_subscription_id: subscriptionId,
                    stripe_customer_id: customerId,
                    updated_at: new Date().toISOString(),
                  };
                  const { data: existingRow } = await supabaseAdmin
                    .from("patient_memberships")
                    .select("id")
                    .eq("plan_id", metadata.plan_id)
                    .eq("patient_user_id", metadata.patient_user_id)
                    .maybeSingle();
                  if (existingRow) {
                    await supabaseAdmin
                      .from("patient_memberships")
                      .update(patch as never)
                      .eq("id", (existingRow as { id: string }).id);
                  } else {
                    await supabaseAdmin.from("patient_memberships").insert({
                      plan_id: metadata.plan_id,
                      profile_id: metadata.profile_id,
                      patient_user_id: metadata.patient_user_id,
                      ...patch,
                    } as never);
                  }
                  // invoice.paid often arrives before this row exists and is
                  // dropped, so credit any already-paid invoices now (idempotent).
                  try {
                    const { syncMembershipCredits } = await import("@/lib/membership-credit-sync.server");
                    await syncMembershipCredits({
                      profileId: metadata.profile_id,
                      patientUserId: metadata.patient_user_id,
                    });
                  } catch (e) {
                    console.error("[stripe webhook] membership first credit sync failed", e);
                  }
                  try {
                    const { data: plan } = await supabaseAdmin
                      .from("membership_plans")
                      .select("name")
                      .eq("id", metadata.plan_id)
                      .maybeSingle();
                    await supabaseAdmin.rpc("create_notification", {
                      p_profile_id: metadata.profile_id,
                      p_type: "membership_signup",
                      p_title: "New membership signup",
                      p_body: `${details?.name ?? details?.email ?? "A patient"} joined ${(plan as { name?: string } | null)?.name ?? "a membership plan"}.`,
                      p_emoji: "💳",
                      p_link: "/dashboard/memberships",
                      p_entity_id: null,
                      p_entity_type: "membership",
                    } as never);
                  } catch (e) {
                    console.error("[stripe webhook] membership notification failed", e);
                  }
                }
                break;
              }

              // Card capture: no money moves. The patient saved a card against
              // the clinic's Stripe account, so store it on the appointment and
              // confirm the booking.
              if (session.mode === "setup" && metadata.kind === "card_capture") {
                const ids = String(metadata.appointment_ids ?? "")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                let paymentMethodId: string | null = null;
                let customerId = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
                try {
                  const setupIntentId = typeof session.setup_intent === "string"
                    ? session.setup_intent
                    : session.setup_intent?.id;
                  if (setupIntentId) {
                    const si = await stripe.setupIntents.retrieve(
                      setupIntentId,
                      {},
                      connectedAccountId ? { stripeAccount: connectedAccountId } : undefined,
                    );
                    paymentMethodId = typeof si.payment_method === "string"
                      ? si.payment_method
                      : si.payment_method?.id ?? null;
                    customerId = customerId ?? (typeof si.customer === "string" ? si.customer : si.customer?.id ?? null);
                  }
                } catch (e) {
                  console.error("[stripe webhook] card_capture setup intent lookup failed", e);
                }
                for (const apptId of ids) {
                  const { data: appt, error: apptErr } = await supabaseAdmin
                    .from("appointments")
                    .update({
                      status: "confirmed",
                      card_captured_at: new Date().toISOString(),
                      payment_hold_expires_at: null,
                    } as never)
                    .eq("id", apptId)
                    .select("profile_id, patient_email")
                    .maybeSingle();
                  if (apptErr) {
                    console.error("[stripe webhook] card_capture appointment update failed", apptErr);
                    continue;
                  }
                  // The reusable card lives on the client record so the clinic
                  // can charge a no-show fee later.
                  const a = appt as { profile_id?: string | null; patient_email?: string | null } | null;
                  if (a?.profile_id && a.patient_email && (customerId || paymentMethodId)) {
                    await supabaseAdmin
                      .from("clinic_clients")
                      .update({
                        ...(customerId ? { stripe_customer_id: customerId } : {}),
                        ...(paymentMethodId ? { stripe_payment_method_id: paymentMethodId } : {}),
                      } as never)
                      .eq("profile_id", a.profile_id)
                      .ilike("email", a.patient_email);
                  }
                  paidAppointmentIds.push(apptId);
                }
                break;
              }


              // Platform subscriptions commonly return `no_payment_required`
              // while the free trial is active. Link them immediately rather
              // than treating them like an unpaid patient booking.
              if (session.mode === "subscription" && metadata.kind === "platform_subscription") {
                const subscriptionId = typeof session.subscription === "string"
                  ? session.subscription
                  : session.subscription?.id;
                const customerId = typeof session.customer === "string"
                  ? session.customer
                  : session.customer?.id;
                if (subscriptionId && customerId) {
                  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
                  const patch = {
                    stripe_customer_id: customerId,
                    stripe_subscription_id: subscription.id,
                    status: subscription.status,
                    cancel_at_period_end: subscription.cancel_at_period_end,
                    current_period_end: (subscription as any).current_period_end
                      ? new Date((subscription as any).current_period_end * 1000).toISOString()
                      : null,
                    trial_end: subscription.trial_end
                      ? new Date(subscription.trial_end * 1000).toISOString()
                      : null,
                    stripe_addon_items: subscription.items.data.map((item) => ({
                      id: item.id, price: item.price.id, quantity: item.quantity,
                    })),
                  };
                  await supabaseAdmin
                    .from("practitioner_subscriptions")
                    .update(patch as never)
                    .eq("profile_id", metadata.profile_id);
                }
                break;
              }

              // Gift card purchases: activate the code and email it once paid.
              if (metadata.kind === "gift_card_purchase" && metadata.gift_card_purchase_id) {
                if (session.payment_status !== "paid") break;
                try {
                  const { data: purchase } = await supabaseAdmin
                    .from("gift_card_purchases")
                    .select("*, gift_cards(name)")
                    .eq("id", metadata.gift_card_purchase_id)
                    .maybeSingle();
                  const p = purchase as any;
                  if (p && p.status !== "active") {
                    await supabaseAdmin
                      .from("gift_card_purchases")
                      .update({ status: "active" })
                      .eq("id", p.id);
                    const to = p.delivery === "buyer" ? p.buyer_email : p.recipient_email;
                    if (to) {
                      const { enqueueAppEmail } = await import("@/lib/email/send.server");
                      await enqueueAppEmail({
                        templateName: "gift-card-delivery",
                        recipientEmail: to,
                        messageId: `gift-card-${p.id}`,
                        templateData: {
                          recipientName: p.recipient_name,
                          buyerName: p.buyer_name,
                          code: p.code,
                          cardName: p.gift_cards?.name ?? "Gift card",
                          amount: p.kind === "value" ? Number(p.initial_amount) : null,
                          expiresAt: p.expires_at,
                          message: p.message,
                          profileId: p.profile_id,
                        },
                      });
                    }
                    // Clinic alerts: in-app bell + email. profile_id may be the owner's login id.
                    try {
                      const { data: clinic } = await supabaseAdmin
                        .from("profiles")
                        .select("id, email, new_booking_email_to")
                        .or(`id.eq.${p.profile_id},user_id.eq.${p.profile_id}`)
                        .limit(1)
                        .maybeSingle();
                      const c = clinic as { id: string; email: string | null; new_booking_email_to: string | null } | null;
                      const amountNum = p.kind === "value" ? Number(p.initial_amount) : null;
                      const valueText = amountNum && amountNum > 0 ? `a £${amountNum.toFixed(2)} gift card` : "a gift card";
                      if (c) {
                        await supabaseAdmin.rpc("create_notification", {
                          p_profile_id: c.id,
                          p_type: "gift_card_purchase",
                          p_title: "New gift card purchased",
                          p_body: `${p.buyer_name || p.buyer_email || "A customer"} purchased ${valueText}${p.recipient_name ? ` for ${p.recipient_name}` : ""}.`,
                          p_emoji: "🎁",
                          p_link: "/dashboard/gift-cards",
                          p_entity_id: p.id,
                          p_entity_type: "gift_card_purchase",
                        } as never);
                        const clinicTo = (c.new_booking_email_to || c.email || "").trim();
                        if (clinicTo) {
                          const { enqueueAppEmail } = await import("@/lib/email/send.server");
                          await enqueueAppEmail({
                            templateName: "gift-card-clinic-alert",
                            recipientEmail: clinicTo,
                            messageId: `gift-card-clinic-${p.id}`,
                            templateData: {
                              buyerName: p.buyer_name,
                              buyerEmail: p.buyer_email,
                              recipientName: p.recipient_name,
                              recipientEmail: p.recipient_email,
                              cardName: p.gift_cards?.name ?? "Gift card",
                              amount: amountNum,
                              code: p.code,
                              message: p.message,
                              profileId: p.profile_id,
                            },
                          });
                        }
                      }
                    } catch (e) {
                      console.error("[stripe-webhook] gift card clinic alert failed", e);
                    }
                  }
                } catch (e) {
                  console.error("[stripe-webhook] gift card activation failed", e);
                }
                break;
              }

              // MODO SMS blast: money lands on MODO's own account, then the
              // texts go out. Idempotent — a retried webhook can't double-send.
              if (metadata.kind === "sms_blast" && metadata.sms_blast_id) {
                if (session.payment_status !== "paid") break;
                try {
                  const { markBlastPaid, dispatchSmsBlast } = await import("@/lib/sms-blast.server");
                  await markBlastPaid({
                    blastId: String(metadata.sms_blast_id),
                    sessionId: session.id,
                    paymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
                  });
                  await dispatchSmsBlast(String(metadata.sms_blast_id));
                } catch (e) {
                  console.error("[stripe-webhook] sms blast dispatch failed", e);
                }
                break;
              }

              // Training courses: confirm the booking (and its calendar entry)
              // once payment lands.
              if (metadata.kind === "training_booking" && metadata.training_booking_id) {
                if (session.payment_status !== "paid") break;
                try {
                  const { data: tb } = await supabaseAdmin
                    .from("training_bookings")
                    .update({
                      payment_status: "paid",
                      status: "confirmed",
                      amount_paid: (session.amount_total ?? 0) / 100,
                      stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
                    })
                    .eq("id", metadata.training_booking_id)
                    .select("appointment_id")
                    .maybeSingle();
                  if (tb?.appointment_id) {
                    await supabaseAdmin
                      .from("appointments")
                      .update({ payment_status: "paid", status: "confirmed" })
                      .eq("id", tb.appointment_id);
                  }
                } catch (e) {
                  console.error("[stripe-webhook] training booking payment failed", e);
                }
                break;
              }

              // Room rental: only confirm the booking once the money lands.
              if (metadata.kind === "room_rental_booking" && metadata.rental_booking_id) {
                if (session.payment_status !== "paid") break;
                try {
                  await supabaseAdmin
                    .from("rental_bookings")
                    .update({ payment_status: "paid", status: "confirmed" })
                    .eq("id", metadata.rental_booking_id);
                  const { sendRentalInvoiceForBooking } = await import("@/lib/room-rental.functions");
                  await sendRentalInvoiceForBooking(String(metadata.rental_booking_id));
                } catch (e) {
                  console.error("[stripe-webhook] rental booking payment failed", e);
                }
                break;
              }

              if (session.payment_status !== "paid") break;
              const paymentLinkId =
                typeof session.payment_link === "string"
                  ? session.payment_link
                  : session.payment_link?.id;
              const paymentIntentId =
                typeof session.payment_intent === "string"
                  ? session.payment_intent
                  : session.payment_intent?.id ?? null;

              // Amount actually paid toward the treatment (exclude the platform
              // surcharge we added as a separate line item so the practitioner
              // sees the true paid-vs-outstanding balance).
              const surchargeCents = Number(metadata.surcharge_cents ?? 0) || 0;
              const totalCents = Number(session.amount_total ?? 0) || 0;
              const treatmentPaidCents = Math.max(0, totalCents - surchargeCents);

              // How the client actually paid (card, Klarna, Clearpay…) so the
              // diary can show a payment-method symbol.
              const { paymentMethodLabelForIntent } = await import("@/lib/payment-method.server");
              const methodLabel = await paymentMethodLabelForIntent(stripe, connectedAccountId, paymentIntentId);

              const buildApptPatch = (kind: string) => {
                const patch: Record<string, unknown> = {
                  status: "confirmed",
                  payment_hold_expires_at: null,
                };
                if (kind === "deposit") {
                  patch.deposit_paid_at = new Date().toISOString();
                  patch.payment_status = "paid";
                } else {
                  patch.payment_status = "paid";
                  patch.payment_method = methodLabel;
                  patch.checkout_completed_at = new Date().toISOString();
                }
                return patch;
              };

              // Records the money atomically: the database ignores a repeat of
              // the same payment intent, so two Stripe events for one charge
              // can never double the paid amount.
              const applyPayment = async (apptId: string, amountCents: number) => {
                await supabaseAdmin.rpc("record_appointment_payment", {
                  p_appointment_id: apptId,
                  p_payment_intent: paymentIntentId ?? "",
                  p_amount_cents: amountCents,
                  p_payment_method: methodLabel,
                });
              };

              if (paymentLinkId) {
                const { data: pl } = await supabaseAdmin
                  .from("payment_links")
                  .update({
                    status: "paid",
                    paid_at: new Date().toISOString(),
                    stripe_payment_intent_id: paymentIntentId,
                  } as never)
                  .eq("stripe_payment_link_id", paymentLinkId)
                  .select("id, appointment_id, kind, profile_id")
                  .maybeSingle();

                const apptId = pl?.appointment_id || metadata.appointment_id;
                if (apptId) {
                  const kind = pl?.kind || metadata.kind || "deposit";
                  const patch = buildApptPatch(kind);
                  await applyPayment(apptId, treatmentPaidCents);
                  await supabaseAdmin
                    .from("appointments")
                    .update(patch as never)
                    .eq("id", apptId);
                  paidAppointmentIds.push(apptId);
                }
              } else if (metadata.appointment_ids) {
                // Checkout Session created directly for a booking (deposit / full)
                const ids = String(metadata.appointment_ids).split(",").map((s) => s.trim()).filter(Boolean);
                if (ids.length > 0) {
                  const kind = metadata.kind || "deposit";
                  const { splitPaymentCents } = await import("@/lib/payment-split.server");
                  const shares = await splitPaymentCents(supabaseAdmin, ids, treatmentPaidCents);
                  for (const apptId of ids) {
                    const patch = buildApptPatch(kind);
                    await applyPayment(apptId, shares.get(apptId) ?? 0);
                    await supabaseAdmin
                      .from("appointments")
                      .update(patch as never)
                      .eq("id", apptId);
                    paidAppointmentIds.push(apptId);
                  }
                }
              }

              // Card-on-file capture (GDPR: only when the practitioner has
              // opted in and the patient paid with card). We store the Stripe
              // Customer + PaymentMethod on clinic_clients so no-show / late
              // cancel fees can be charged later off-session.
              if (metadata.save_card_on_file === "1" && connectedAccountId) {
                try {
                  const full = await stripe.checkout.sessions.retrieve(
                    session.id,
                    { expand: ["payment_intent", "payment_intent.payment_method"] },
                    { stripeAccount: connectedAccountId },
                  );
                  const pi = full.payment_intent as Stripe.PaymentIntent | null;
                  const pm = pi?.payment_method as Stripe.PaymentMethod | null;
                  const customerId = typeof full.customer === "string"
                    ? full.customer
                    : full.customer?.id ?? null;
                  const card = pm?.card;
                  const email = (metadata.patient_email || full.customer_details?.email || "").toLowerCase();
                  if (customerId && pm?.id && card && email) {
                    // Look up profile_id from the first paid appointment.
                    let profileId: string | null = null;
                    if (paidAppointmentIds[0]) {
                      const { data: appt } = await supabaseAdmin
                        .from("appointments")
                        .select("profile_id")
                        .eq("id", paidAppointmentIds[0])
                        .maybeSingle();
                      profileId = (appt as { profile_id?: string } | null)?.profile_id ?? null;
                    }
                    if (profileId) {
                      const { data: existing } = await supabaseAdmin
                        .from("clinic_clients")
                        .select("id")
                        .eq("profile_id", profileId)
                        .ilike("email", email)
                        .maybeSingle();
                      const patch = {
                        stripe_customer_id: customerId,
                        stripe_payment_method_id: pm.id,
                        card_brand: card.brand,
                        card_last4: card.last4,
                        card_exp_month: card.exp_month,
                        card_exp_year: card.exp_year,
                        card_saved_at: new Date().toISOString(),
                        card_save_consent_at: new Date().toISOString(),
                      };
                      if (existing?.id) {
                        await supabaseAdmin
                          .from("clinic_clients")
                          .update(patch as never)
                          .eq("id", existing.id);
                      } else {
                        await supabaseAdmin
                          .from("clinic_clients")
                          .insert({
                            profile_id: profileId,
                            email,
                            full_name: full.customer_details?.name || email,
                            ...patch,
                          } as never);
                      }
                    }
                  }
                } catch (e) {
                  console.error("[stripe/webhook] card-on-file capture failed", e);
                }
              }
              break;

            }

            case "checkout.session.expired": {
              // Patient abandoned the checkout — release the slot immediately.
              const session = event.data.object as Stripe.Checkout.Session;
              const metadata = session.metadata ?? {};
              if (metadata.appointment_ids) {
                const ids = String(metadata.appointment_ids).split(",").map((s) => s.trim()).filter(Boolean);
                if (ids.length > 0) {
                  await supabaseAdmin
                    .from("appointments")
                    .update({ status: "cancelled", payment_hold_expires_at: null } as never)
                    .in("id", ids)
                    .eq("payment_status", "pending");
                }
              }
              break;
            }

            case "checkout.session.async_payment_failed": {
              const session = event.data.object as Stripe.Checkout.Session;
              const paymentLinkId =
                typeof session.payment_link === "string"
                  ? session.payment_link
                  : session.payment_link?.id;
              if (paymentLinkId) {
                await supabaseAdmin
                  .from("payment_links")
                  .update({ status: "failed" } as never)
                  .eq("stripe_payment_link_id", paymentLinkId);
              }
              break;
            }

            case "setup_intent.succeeded": {
              // Card capture routed through our embedded Payment Element:
              // nothing is charged, so there's no PaymentIntent — this fires on
              // the connected account once the card is stored.
              const si = event.data.object as Stripe.SetupIntent;
              const metadata = si.metadata ?? {};
              if (metadata.kind !== "card_capture" || !metadata.appointment_ids) break;
              const ids = String(metadata.appointment_ids)
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              const paymentMethodId = typeof si.payment_method === "string"
                ? si.payment_method
                : si.payment_method?.id ?? null;
              const customerId = typeof si.customer === "string"
                ? si.customer
                : si.customer?.id ?? null;
              for (const apptId of ids) {
                // appointments has no client_id column — selecting it made the
                // whole update fail, so saved cards were never recorded.
                const { data: appt, error: apptErr } = await supabaseAdmin
                  .from("appointments")
                  .update({
                    status: "confirmed",
                    card_captured_at: new Date().toISOString(),
                    payment_hold_expires_at: null,
                  } as never)
                  .eq("id", apptId)
                  .select("profile_id, patient_email")
                  .maybeSingle();
                if (apptErr) {
                  console.error("[stripe webhook] card_capture appointment update failed", apptErr);
                  continue;
                }
                const a = appt as { profile_id?: string | null; patient_email?: string | null } | null;
                if (a?.profile_id && a.patient_email && (customerId || paymentMethodId)) {
                  await supabaseAdmin
                    .from("clinic_clients")
                    .update({
                      ...(customerId ? { stripe_customer_id: customerId } : {}),
                      ...(paymentMethodId ? { stripe_payment_method_id: paymentMethodId } : {}),
                    } as never)
                    .eq("profile_id", a.profile_id)
                    .ilike("email", a.patient_email);
                }
                paidAppointmentIds.push(apptId);
              }
              break;
            }


            case "payment_intent.succeeded": {
              // Embedded card payments use our own Payment Element instead of
              // Stripe hosted Checkout. There is no checkout.session.completed
              // event to hook into — this payment_intent.succeeded fires on
              // the connected account when the patient pays.
              const pi = event.data.object as Stripe.PaymentIntent;
              const metadata = pi.metadata ?? {};
              if (!metadata.appointment_ids) break;
              if (!connectedAccountId) break;

              const surchargeCents = Number(metadata.surcharge_cents ?? 0) || 0;
              const totalCents = Number(pi.amount_received ?? pi.amount ?? 0) || 0;
              const treatmentPaidCents = Math.max(0, totalCents - surchargeCents);
              const kind = metadata.kind || "deposit";

              // How the client actually paid (card, Klarna, Clearpay…).
              const { paymentMethodLabelForIntent } = await import("@/lib/payment-method.server");
              const methodLabel = await paymentMethodLabelForIntent(stripe, connectedAccountId, pi.id);

              const buildApptPatch = () => {
                const patch: Record<string, unknown> = {
                  status: "confirmed",
                  payment_hold_expires_at: null,
                };
                if (kind === "deposit") {
                  patch.deposit_paid_at = new Date().toISOString();
                  patch.payment_status = "paid";
                } else {
                  patch.payment_status = "paid";
                  patch.payment_method = methodLabel;
                  patch.checkout_completed_at = new Date().toISOString();
                }
                return patch;
              };

              const ids = String(metadata.appointment_ids)
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              const { splitPaymentCents } = await import("@/lib/payment-split.server");
              const shares = await splitPaymentCents(supabaseAdmin, ids, treatmentPaidCents);
              for (const apptId of ids) {
                const patch = buildApptPatch();
                // Atomic + idempotent: a second event for the same charge is
                // ignored by the database, so the paid amount cannot double.
                await supabaseAdmin.rpc("record_appointment_payment", {
                  p_appointment_id: apptId,
                  p_payment_intent: pi.id,
                  p_amount_cents: shares.get(apptId) ?? 0,
                  p_payment_method: methodLabel,
                });
                await supabaseAdmin
                  .from("appointments")
                  .update(patch as never)
                  .eq("id", apptId);
                paidAppointmentIds.push(apptId);
              }

              // Persist the saved PaymentMethod onto clinic_clients only when
              // the practitioner has enabled save-card-on-file. Embedded card
              // deposit payments still confirm here, but do not store cards.
              if (metadata.save_card_on_file === "1") {
                try {
                  const full = await stripe.paymentIntents.retrieve(
                    pi.id,
                    { expand: ["payment_method"] },
                    { stripeAccount: connectedAccountId },
                  );
                  const pm = full.payment_method as Stripe.PaymentMethod | null;
                  const customerId =
                    typeof full.customer === "string"
                      ? full.customer
                      : full.customer?.id ?? null;
                  const card = pm?.card;
                  const email = (metadata.patient_email || "").toLowerCase();
                  if (customerId && pm?.id && card && email && paidAppointmentIds[0]) {
                    const { data: appt } = await supabaseAdmin
                      .from("appointments")
                      .select("profile_id")
                      .eq("id", paidAppointmentIds[0])
                      .maybeSingle();
                    const profileId = (appt as { profile_id?: string } | null)?.profile_id ?? null;
                    if (profileId) {
                      const { data: existing } = await supabaseAdmin
                        .from("clinic_clients")
                        .select("id, full_name")
                        .eq("profile_id", profileId)
                        .ilike("email", email)
                        .maybeSingle();
                      const patch = {
                        stripe_customer_id: customerId,
                        stripe_payment_method_id: pm.id,
                        card_brand: card.brand,
                        card_last4: card.last4,
                        card_exp_month: card.exp_month,
                        card_exp_year: card.exp_year,
                        card_saved_at: new Date().toISOString(),
                        card_save_consent_at: new Date().toISOString(),
                      };
                      if (existing?.id) {
                        await supabaseAdmin
                          .from("clinic_clients")
                          .update(patch as never)
                          .eq("id", existing.id);
                      } else {
                        await supabaseAdmin
                          .from("clinic_clients")
                          .insert({
                            profile_id: profileId,
                            email,
                            full_name: email,
                            ...patch,
                          } as never);
                      }
                    }
                  }
                } catch (e) {
                  console.error("[stripe/webhook] embedded card-on-file capture failed", e);
                }
              }
              break;
            }

            case "charge.refunded": {
              const charge = event.data.object as Stripe.Charge;
              const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
              if (pi) {
                await supabaseAdmin
                  .from("payment_links")
                  .update({ status: "refunded" } as never)
                  .eq("stripe_payment_intent_id", pi);
              }
              break;
            }

            case "account.updated": {
              const account = event.data.object as Stripe.Account;
              const accountId = account.id ?? connectedAccountId;
              if (accountId) {
                const status = account.charges_enabled
                  ? "active"
                  : account.details_submitted
                    ? "pending"
                    : "incomplete";
                await supabaseAdmin
                  .from("profiles")
                  .update({ stripe_connect_onboarding_status: status } as never)
                  .eq("stripe_connect_account_id", accountId);
                // Team members can have their own connected account too.
                await supabaseAdmin
                  .from("staff_members")
                  .update({ stripe_account_status: status } as never)
                  .eq("stripe_account_id", accountId);
              }
              break;
            }

            case "account.application.deauthorized": {
              // Practitioner revoked MODO's access from inside their own Stripe dashboard.
              const accountId = connectedAccountId;
              if (accountId) {
                await supabaseAdmin
                  .from("profiles")
                  .update({
                    stripe_connect_account_id: null,
                    stripe_connect_onboarding_status: "not_started",
                    stripe_connect_type: null,
                  } as never)
                  .eq("stripe_connect_account_id", accountId);
                // Same for a team member's own account.
                await supabaseAdmin
                  .from("staff_members")
                  .update({
                    stripe_account_id: null,
                    stripe_account_status: "not_started",
                  } as never)
                  .eq("stripe_account_id", accountId);
              }
              break;
            }

            case "customer.subscription.created":
            case "customer.subscription.updated":
            case "customer.subscription.deleted": {
              const s = event.data.object as Stripe.Subscription;
              // Patient membership subscriptions live on the connected account.
              if (s.metadata?.kind === "membership") {
                const status =
                  event.type === "customer.subscription.deleted"
                    ? "cancelled"
                    : s.pause_collection
                      ? "paused"
                      : s.status === "active" || s.status === "trialing"
                        ? "active"
                        : s.status === "past_due" || s.status === "unpaid"
                          ? "past_due"
                          : "cancelled";
                await supabaseAdmin
                  .from("patient_memberships")
                  .update({
                    status,
                    current_period_end: (s as any).current_period_end
                      ? new Date((s as any).current_period_end * 1000).toISOString()
                      : null,
                    updated_at: new Date().toISOString(),
                  } as never)
                  .eq("stripe_subscription_id", s.id);
                break;
              }
              const isPlatform = (s.metadata?.kind === "platform_subscription") ||
                !connectedAccountId; // platform-level events have no connect account
              if (!isPlatform) break;

              const customerId = typeof s.customer === "string" ? s.customer : s.customer?.id;
              if (!customerId) break;

              const patch: Record<string, unknown> = {
                stripe_subscription_id: s.id,
                status: s.status,
                cancel_at_period_end: s.cancel_at_period_end,
                current_period_end: (s as any).current_period_end
                  ? new Date((s as any).current_period_end * 1000).toISOString()
                  : null,
                trial_end: s.trial_end ? new Date(s.trial_end * 1000).toISOString() : null,
                stripe_addon_items: s.items?.data?.map((it) => ({
                  id: it.id, price: it.price?.id, quantity: it.quantity,
                })) ?? [],
              };
              if (event.type === "customer.subscription.deleted") {
                patch.status = "canceled";
              }
              const profileId = s.metadata?.profile_id;
              const query = supabaseAdmin
                .from("practitioner_subscriptions")
                .update({ ...patch, stripe_customer_id: customerId } as never);
              if (profileId) await query.eq("profile_id", profileId);
              else await query.eq("stripe_customer_id", customerId);
              break;
            }

            case "invoice.created":
            case "invoice.finalized":
            case "invoice.updated":
            case "invoice.paid":
            case "invoice.payment_succeeded":
            case "invoice.payment_failed":
            case "invoice.voided":
            case "invoice.marked_uncollectible": {
              const inv = event.data.object as Stripe.Invoice;
              // Membership invoices land on the practitioner's connected
              // account. Credit the patient's savings pot on each paid
              // invoice; mark past_due on failure. Idempotent on invoice id.
              if (connectedAccountId) {
                const subId = invoiceSubscriptionId(inv);
                if (!subId) break;
                let { data: membership } = await supabaseAdmin
                  .from("patient_memberships")
                  .select("id, profile_id, patient_user_id, membership_plans(credit_cents)")
                  .eq("stripe_subscription_id", subId)
                  .maybeSingle();
                if (!membership) {
                  // The first invoice can land before checkout.session.completed
                  // stored the subscription id. Recover via the subscription's
                  // own metadata and attach the id to the right membership row.
                  try {
                    const sub = await stripe.subscriptions.retrieve(
                      subId,
                      {},
                      connectedAccountId ? { stripeAccount: connectedAccountId } : undefined,
                    );
                    const md = sub.metadata ?? {};
                    if (md.kind === "membership" && md.plan_id && md.patient_user_id) {
                      const { data: row } = await supabaseAdmin
                        .from("patient_memberships")
                        .select("id, profile_id, patient_user_id, membership_plans(credit_cents)")
                        .eq("plan_id", md.plan_id)
                        .eq("patient_user_id", md.patient_user_id)
                        .maybeSingle();
                      if (row) {
                        await supabaseAdmin
                          .from("patient_memberships")
                          .update({ stripe_subscription_id: subId } as never)
                          .eq("id", (row as { id: string }).id);
                        membership = row;
                      }
                    }
                  } catch (e) {
                    console.error("[stripe webhook] membership subscription lookup failed", e);
                  }
                }
                const mm = membership as {
                  id: string; profile_id: string; patient_user_id: string;
                  membership_plans?: { credit_cents: number } | null;
                } | null;
                if (!mm) break; // not a membership subscription — ignore
                if (event.type === "invoice.payment_failed") {
                  await supabaseAdmin
                    .from("patient_memberships")
                    .update({ status: "past_due", updated_at: new Date().toISOString() } as never)
                    .eq("id", mm.id);
                  break;
                }
                if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded") {
                  const creditCents = Number(mm.membership_plans?.credit_cents ?? 0);
                  await supabaseAdmin
                    .from("patient_memberships")
                    .update({ status: "active", updated_at: new Date().toISOString() } as never)
                    .eq("id", mm.id);
                  if (creditCents > 0) {
                    // ref_id is uuid so can't hold a Stripe invoice id — the
                    // invoice id goes in the note and acts as the dedupe key.
                    const { data: dup } = await supabaseAdmin
                      .from("patient_credit_ledger")
                      .select("id")
                      .eq("ref_type", "membership_invoice")
                      .eq("ref_id", mm.id)
                      .eq("note", `Membership top-up ${inv.id}`)
                      .limit(1);
                    if (!(dup ?? []).length) {
                      await supabaseAdmin.from("patient_credit_ledger").insert({
                        patient_user_id: mm.patient_user_id,
                        clinic_profile_id: mm.profile_id,
                        delta_pennies: creditCents,
                        reason: "membership_credit",
                        ref_type: "membership_invoice",
                        ref_id: mm.id,
                        note: `Membership top-up ${inv.id}`,
                      } as never);
                      try {
                        await supabaseAdmin.rpc("create_notification", {
                          p_profile_id: mm.profile_id,
                          p_type: "membership_payment",
                          p_title: "Membership payment received",
                          p_body: `£${(creditCents / 100).toFixed(2)} credit added to a patient's account.`,
                          p_emoji: "💰",
                          p_link: "/dashboard/memberships",
                          p_entity_id: null,
                          p_entity_type: "membership",
                        } as never);
                      } catch (e) {
                        console.error("[stripe webhook] membership payment notification failed", e);
                      }
                    }
                  }
                }
                break;
              }
              const customerId = typeof inv.customer === "string" ? inv.customer : inv.customer?.id;
              if (!customerId) break;

              // Locate the practitioner this invoice belongs to.
              const { data: subRow } = await supabaseAdmin
                .from("practitioner_subscriptions")
                .select("profile_id")
                .eq("stripe_customer_id", customerId)
                .maybeSingle();
              const profileId = (subRow as { profile_id?: string } | null)?.profile_id;
              if (!profileId) break;

              const anyInv = inv as unknown as {
                period_start?: number; period_end?: number; due_date?: number | null;
                status_transitions?: { paid_at?: number | null };
                last_finalization_error?: { message?: string } | null;
                subscription?: string | { id?: string } | null;
              };
              const subId =
                typeof anyInv.subscription === "string" ? anyInv.subscription :
                (anyInv.subscription && "id" in anyInv.subscription ? anyInv.subscription.id : null) ?? null;
              const paidAt = anyInv.status_transitions?.paid_at
                ? new Date(anyInv.status_transitions.paid_at * 1000).toISOString()
                : null;

              const row = {
                profile_id: profileId,
                stripe_invoice_id: inv.id!,
                stripe_customer_id: customerId,
                stripe_subscription_id: subId,
                number: inv.number ?? null,
                status: inv.status ?? "open",
                currency: (inv.currency ?? "gbp").toLowerCase(),
                amount_due_cents: Number(inv.amount_due ?? 0),
                amount_paid_cents: Number(inv.amount_paid ?? 0),
                amount_remaining_cents: Number(inv.amount_remaining ?? 0),
                attempt_count: Number(inv.attempt_count ?? 0),
                hosted_invoice_url: inv.hosted_invoice_url ?? null,
                invoice_pdf: inv.invoice_pdf ?? null,
                period_start: anyInv.period_start ? new Date(anyInv.period_start * 1000).toISOString() : null,
                period_end: anyInv.period_end ? new Date(anyInv.period_end * 1000).toISOString() : null,
                due_date: anyInv.due_date ? new Date(anyInv.due_date * 1000).toISOString() : null,
                paid_at: paidAt,
                last_payment_error:
                  event.type === "invoice.payment_failed"
                    ? (anyInv.last_finalization_error?.message ?? "Payment failed")
                    : null,
              };

              await supabaseAdmin
                .from("platform_invoices")
                .upsert(row as never, { onConflict: "stripe_invoice_id" });

              if (event.type === "invoice.payment_failed") {
                await supabaseAdmin
                  .from("practitioner_subscriptions")
                  .update({ status: "past_due" } as never)
                  .eq("stripe_customer_id", customerId);
                // Fire arrears email (non-blocking).
                try {
                  const { sendPlatformArrearsEmail } = await import("@/lib/email/send.server");
                  await sendPlatformArrearsEmail({
                    profileId,
                    stripeInvoiceId: inv.id!,
                    amountDueCents: Number(inv.amount_due ?? 0),
                    currency: (inv.currency ?? "gbp").toLowerCase(),
                    hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
                    attemptCount: Number(inv.attempt_count ?? 0),
                  });
                } catch (e) {
                  console.error("[stripe-webhook] arrears email failed", e);
                }
                // Separate from the clinic notice: notify every current platform admin.
                try {
                  const { notifyPlatformPaymentFailure } = await import("@/lib/platform-payment-alert.server");
                  await notifyPlatformPaymentFailure(supabaseAdmin, {
                    profileId,
                    stripeInvoiceId: inv.id!,
                    amountDueCents: Number(inv.amount_due ?? 0),
                    currency: (inv.currency ?? "gbp").toLowerCase(),
                    hostedInvoiceUrl: inv.hosted_invoice_url ?? null,
                    attemptCount: Number(inv.attempt_count ?? 0),
                    failureReason: anyInv.last_finalization_error?.message ?? "Payment failed — see Stripe for decline details",
                  });
                } catch (e) {
                  console.error("[stripe-webhook] platform admin payment alert failed", e);
                }
              } else if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded") {
                const { getStripeStable } = await import("@/lib/stripe.server");
                const { syncRecoveryPaymentMethod } = await import("@/lib/subscription-recovery.server");
                await syncRecoveryPaymentMethod(getStripeStable(), customerId);
                // Clear past_due when the outstanding invoice is settled.
                await supabaseAdmin
                  .from("practitioner_subscriptions")
                  .update({ status: "active" } as never)
                  .eq("stripe_customer_id", customerId)
                  .eq("status", "past_due");

                // First successful MODO payment makes any referral count, so
                // the practitioner who introduced them banks their reward.
                if (profileId) {
                  try {
                    const rr = await import("@/lib/referral-rewards.server");
                    if (rr.REFERRAL_RULES_V2_LIVE) {
                      await rr.handleReferralInvoicePaid(profileId, inv.id!, Number(inv.amount_paid ?? 0));
                    } else {
                      const { qualifyReferralForProfile } = await import("@/lib/practitioner-referrals.functions");
                      await qualifyReferralForProfile(profileId);
                    }
                  } catch (e) {
                    console.error("[stripe-webhook] referral qualify failed", e);
                  }
                }
              }

              break;
            }

          }
        } catch (err) {
          console.error("[stripe-webhook] handler error", event.type, err);
          return new Response("Handler error", { status: 500 });
        }

        // Send branded booking-confirmation emails for appointments paid in
        // this event. Non-blocking — never fail the webhook because email
        // rendering failed. Idempotent via message_id = booking-confirm-<id>.
        if (paidAppointmentIds.length > 0) {
          try {
            const { sendBookingConfirmationEmails } = await import("@/lib/email/send.server");
            await sendBookingConfirmationEmails(paidAppointmentIds);
          } catch (e) {
            console.error("[stripe-webhook] confirmation email failed", e);
          }
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});

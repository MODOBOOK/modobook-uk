type GiftCardPaymentMethod = "card" | "klarna" | "afterpay_clearpay";

/** Use the amount being charged, not the voucher's redemption value. */
export function giftCardPaymentMethods(
  chargeCents: number,
  settings: { payment_klarna_enabled: boolean; payment_clearpay_enabled: boolean },
): GiftCardPaymentMethod[] {
  const methods: GiftCardPaymentMethod[] = ["card"];
  if (chargeCents < 100 || chargeCents > 100000) return methods;
  if (settings.payment_klarna_enabled) methods.push("klarna");
  if (settings.payment_clearpay_enabled) methods.push("afterpay_clearpay");
  return methods;
}
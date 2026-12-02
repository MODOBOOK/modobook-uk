/**
 * MODO no longer adds a platform fee to any payment. Clinics pay Stripe's
 * standard processing fees out of their payouts, per Stripe's own pricing.
 * Kept as a no-op so existing callers stay simple.
 */
export const PLATFORM_FEE_LABEL = "Platform fee";

export function platformFeeCents(_amountCents: number, _passToCustomer: boolean): number {
  return 0;
}

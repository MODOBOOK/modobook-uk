/** Reconcile both missed failures/cancellations and missed payment recovery. */
export async function reconcileSubscriptionFromStripe(
  _supabase: any,
  profileId: string,
  email?: string | null,
): Promise<boolean> {
  try {
    const { getStripe } = await import('./stripe.server');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { reconcileBilling } = await import('./billing-reconcile-core.server');
    return await reconcileBilling(getStripe(), supabaseAdmin, profileId, email);
  } catch (error) {
    console.error('[billing-reconcile] failed', error);
    return false;
  }
}

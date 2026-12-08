import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'

// Called only after adminOverview verifies the caller's platform-admin role.
export async function countPaidActiveSubscriptions(db: SupabaseClient<Database>) {
  const { count, error } = await db
    .from('practitioner_subscriptions')
    .select('profile_id', { count: 'exact', head: true })
    .eq('status', 'active')
    .eq('comped', false)
    .not('stripe_subscription_id', 'is', null)
  if (error) throw error
  return count ?? 0
}
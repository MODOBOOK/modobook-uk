/** Server-side subscription check: dashboard data must not load once a clinic's access has ended. */
export async function assertPlatformAccess(supabase: any, profileId: string): Promise<void> {
  const { data, error } = await supabase.rpc("practitioner_billing_status", { _profile_id: profileId });
  if (error) throw new Error("Could not verify your subscription");
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.has_access) throw new Error("Your MODO subscription needs attention before this can be viewed");
}

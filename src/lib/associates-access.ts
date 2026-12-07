export type AssociateAccessProfile = {
  plan_tier?: string | null;
};

/** Solo practitioners can receive clinic links, but cannot host associates. */
export function canHostAssociates(profile: AssociateAccessProfile | null | undefined) {
  return profile?.plan_tier !== "solo";
}

export function assertCanHostAssociates(profile: AssociateAccessProfile | null | undefined) {
  if (!canHostAssociates(profile)) {
    throw new Error("Hosting associates is part of MODO Collective.");
  }
}

export function canRespondToAssociateInvite(
  link: { associate_profile_id?: string | null; invited_email?: string | null },
  profile: { id: string; email?: string | null },
) {
  if (link.associate_profile_id === profile.id) return true;
  const invitedEmail = link.invited_email?.trim().toLowerCase();
  const profileEmail = profile.email?.trim().toLowerCase();
  return Boolean(invitedEmail && profileEmail && invitedEmail === profileEmail);
}

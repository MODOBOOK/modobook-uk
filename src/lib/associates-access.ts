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

/** The role and community scope required for application permission checks. */
export type PermissionProfile = {
  role: 'visitor' | 'steward';
  communityId: string | null;
};

/**
 * Returns whether the profile belongs to a community steward.
 *
 * @param profile - The authenticated user's profile, or null when no profile exists.
 * @returns True only when the profile has the steward role.
 */
export function isSteward(
  profile: PermissionProfile | null | undefined,
): boolean {
  return profile?.role === 'steward';
}

/**
 * Returns whether a profile can edit content belonging to the specified community.
 *
 * @param profile - The authenticated user's profile, or null when no profile exists.
 * @param communityId - The community that owns the content.
 * @returns True only when the profile is a steward linked to that community.
 */
export function canEditCommunity(
  profile: PermissionProfile | null | undefined,
  communityId: string,
): boolean {
  return (
    profile !== null &&
    profile !== undefined &&
    isSteward(profile) &&
    profile.communityId === communityId
  );
}

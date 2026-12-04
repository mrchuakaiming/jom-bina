/** Supported application roles. */
export type UserRole = 'user' | 'steward' | 'ngo' | 'admin';

/** The role and scope required for application permission checks. */
export type PermissionProfile = {
  role: UserRole;
  communityId: string | null;
  organisationId?: string | null;
};

/**
 * Returns whether the profile belongs to a community steward.
 */
export function isSteward(
  profile: PermissionProfile | null | undefined,
): boolean {
  return profile?.role === 'steward';
}

/**
 * Returns whether the profile belongs to a platform admin.
 */
export function isAdmin(profile: PermissionProfile | null | undefined): boolean {
  return profile?.role === 'admin';
}

/**
 * Returns whether the profile belongs to an NGO organisation account.
 */
export function isNgo(profile: PermissionProfile | null | undefined): boolean {
  return profile?.role === 'ngo';
}

/**
 * Returns whether a profile can edit content belonging to the specified community.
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

/**
 * Returns whether a profile can manage content for the specified organisation.
 */
export function canManageOrganisation(
  profile: PermissionProfile | null | undefined,
  organisationId: string,
): boolean {
  return (
    profile !== null &&
    profile !== undefined &&
    isNgo(profile) &&
    profile.organisationId === organisationId
  );
}

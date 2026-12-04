import { describe, expect, it } from 'vitest';

import {
  canEditCommunity,
  canManageOrganisation,
  isAdmin,
  isNgo,
  isSteward,
  type PermissionProfile,
} from '../../src/lib/domain/permissions';

const stewardProfile: PermissionProfile = {
  role: 'steward',
  communityId: 'community-a',
  organisationId: null,
};

const userProfile: PermissionProfile = {
  role: 'user',
  communityId: null,
  organisationId: null,
};

const ngoProfile: PermissionProfile = {
  role: 'ngo',
  communityId: null,
  organisationId: 'org-a',
};

const adminProfile: PermissionProfile = {
  role: 'admin',
  communityId: null,
  organisationId: null,
};

describe('role helpers', () => {
  it('identifies a steward profile', () => {
    expect(isSteward(stewardProfile)).toBe(true);
    expect(isSteward(userProfile)).toBe(false);
  });

  it('identifies an admin profile', () => {
    expect(isAdmin(adminProfile)).toBe(true);
    expect(isAdmin(userProfile)).toBe(false);
  });

  it('identifies an NGO profile', () => {
    expect(isNgo(ngoProfile)).toBe(true);
    expect(isNgo(userProfile)).toBe(false);
  });

  it('returns false when the profile is missing', () => {
    expect(isSteward(null)).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
    expect(isNgo(null)).toBe(false);
  });
});

describe('canEditCommunity', () => {
  it('allows a steward to edit their linked community', () => {
    expect(canEditCommunity(stewardProfile, 'community-a')).toBe(true);
  });

  it('rejects a steward editing another community', () => {
    expect(canEditCommunity(stewardProfile, 'community-b')).toBe(false);
  });

  it('rejects a steward with no linked community', () => {
    const unscopedSteward: PermissionProfile = {
      role: 'steward',
      communityId: null,
      organisationId: null,
    };

    expect(canEditCommunity(unscopedSteward, 'community-a')).toBe(false);
  });

  it('rejects non-stewards from editing community content', () => {
    expect(canEditCommunity(userProfile, 'community-a')).toBe(false);
    expect(canEditCommunity(ngoProfile, 'community-a')).toBe(false);
    expect(canEditCommunity(adminProfile, 'community-a')).toBe(false);
  });

  it('rejects a missing or invalid profile', () => {
    expect(canEditCommunity(null, 'community-a')).toBe(false);
    expect(canEditCommunity(undefined, 'community-a')).toBe(false);
  });
});

describe('canManageOrganisation', () => {
  it('allows an NGO account to manage its linked organisation', () => {
    expect(canManageOrganisation(ngoProfile, 'org-a')).toBe(true);
  });

  it('rejects an NGO account managing another organisation', () => {
    expect(canManageOrganisation(ngoProfile, 'org-b')).toBe(false);
  });

  it('rejects non-NGO profiles from managing organisations', () => {
    expect(canManageOrganisation(userProfile, 'org-a')).toBe(false);
    expect(canManageOrganisation(stewardProfile, 'org-a')).toBe(false);
    expect(canManageOrganisation(adminProfile, 'org-a')).toBe(false);
  });

  it('rejects an NGO account with no linked organisation', () => {
    const unscopedNgo: PermissionProfile = {
      role: 'ngo',
      communityId: null,
      organisationId: null,
    };

    expect(canManageOrganisation(unscopedNgo, 'org-a')).toBe(false);
  });

  it('rejects a missing or invalid profile', () => {
    expect(canManageOrganisation(null, 'org-a')).toBe(false);
    expect(canManageOrganisation(undefined, 'org-a')).toBe(false);
  });
});

describe('admin-only verification', () => {
  it('allows only an admin profile to verify submitted content', () => {
    expect(isAdmin(adminProfile)).toBe(true);
    expect(isAdmin(stewardProfile)).toBe(false);
    expect(isAdmin(ngoProfile)).toBe(false);
    expect(isAdmin(userProfile)).toBe(false);
  });

  it('denies verification when the profile is missing or invalid', () => {
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
    expect(canManageOrganisation(null, 'org-a')).toBe(false);
  });
});

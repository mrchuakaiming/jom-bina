import { describe, expect, it } from 'vitest';

import {
  canEditCommunity,
  isSteward,
  type PermissionProfile,
} from '../../src/lib/domain/permissions';

const stewardProfile: PermissionProfile = {
  role: 'steward',
  communityId: 'community-a',
};

const visitorProfile: PermissionProfile = {
  role: 'visitor',
  communityId: null,
};

describe('isSteward', () => {
  it('identifies a steward profile', () => {
    expect(isSteward(stewardProfile)).toBe(true);
  });

  it('does not identify a visitor profile as a steward', () => {
    expect(isSteward(visitorProfile)).toBe(false);
  });

  it('returns false when the profile is missing', () => {
    expect(isSteward(null)).toBe(false);
    expect(isSteward(undefined)).toBe(false);
  });
});

describe('canEditCommunity', () => {
  it('allows a steward to edit their linked community', () => {
    expect(canEditCommunity(stewardProfile, 'community-a')).toBe(true);
  });

  it('rejects a steward editing another community', () => {
    expect(canEditCommunity(stewardProfile, 'community-b')).toBe(false);
  });

  it('rejects visitors from editing community content', () => {
    expect(canEditCommunity(visitorProfile, 'community-a')).toBe(false);
  });

  it('rejects profiles without an assigned community', () => {
    expect(
      canEditCommunity({ role: 'steward', communityId: null }, 'community-a'),
    ).toBe(false);
  });

  it('rejects a missing profile', () => {
    expect(canEditCommunity(null, 'community-a')).toBe(false);
    expect(canEditCommunity(undefined, 'community-a')).toBe(false);
  });
});

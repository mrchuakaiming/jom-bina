/**
 * Tests for the reusable protected-action gate.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { requireSession } from '../../../src/lib/server/protected-action';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();

vi.mock('../../../src/lib/server/user-profile', () => ({
  ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args),
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const USER_ID = '20000000-0000-4000-8000-000000000001';

function createEvent({
  session,
  pathname = '/passport',
}: {
  session: { user: { id: string } } | null;
  pathname?: string;
}) {
  return {
    url: new URL(`http://localhost${pathname}`),
    locals: {
      safeGetSession: vi
        .fn()
        .mockResolvedValue({ session, user: session?.user ?? null }),
      supabase: {},
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('requireSession', () => {
  beforeEach(() => {
    ensureUserProfileMock.mockReset();
  });

  it('redirects an unauthenticated request to sign-in with a return URL', async () => {
    const event = createEvent({ session: null });

    await expect(requireSession(event as never)).rejects.toMatchObject({
      status: 303,
      location: `/auth/sign-in?redirectTo=${encodeURIComponent('/passport')}`,
    });
    expect(ensureUserProfileMock).not.toHaveBeenCalled();
  });

  it('redirects when the profile cannot be loaded or created', async () => {
    ensureUserProfileMock.mockResolvedValue(null);
    const event = createEvent({ session: { user: { id: USER_ID } } });

    await expect(requireSession(event as never)).rejects.toMatchObject({
      status: 303,
      location: `/auth/sign-in?redirectTo=${encodeURIComponent('/passport')}`,
    });
  });

  it('returns the trusted user ID and profile for a signed-in user', async () => {
    const profile: UserProfile = {
      id: USER_ID,
      role: 'steward',
      communityId: 'community-a',
      organisationId: null,
    };
    ensureUserProfileMock.mockResolvedValue(profile);
    const event = createEvent({
      session: { user: { id: USER_ID } },
      pathname: '/communities/community-a/edit',
    });

    const context = await requireSession(event as never);

    expect(context.userId).toBe(USER_ID);
    expect(context.profile).toEqual(profile);
    expect(ensureUserProfileMock).toHaveBeenCalledWith({}, USER_ID);
  });

  it('preserves the original path in the sign-in return URL', async () => {
    const event = createEvent({ session: null, pathname: '/activities/drive-1' });

    await expect(requireSession(event as never)).rejects.toMatchObject({
      location: `/auth/sign-in?redirectTo=${encodeURIComponent('/activities/drive-1')}`,
    });
  });
});

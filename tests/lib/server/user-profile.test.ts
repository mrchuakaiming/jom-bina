/**
 * Tests for user profile bootstrap and loading.
 */
import { describe, expect, it, vi } from 'vitest';

import {
  ensureUserProfile,
  getUserProfile,
  type UserProfile,
} from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const USER_ID = '20000000-0000-4000-8000-000000000001';

function createQueryMock(rows: Record<string, unknown>[] | null, error: unknown = null) {
  const builder = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: rows === null ? null : rows[0], error }),
    insert: vi.fn().mockResolvedValue({ error: null }),
  };

  return builder;
}

type QueryBuilder = ReturnType<typeof createQueryMock>;

function createSupabaseMock(firstBuilder: QueryBuilder, secondBuilder?: QueryBuilder) {
  let callCount = 0;
  const builders = secondBuilder ? [firstBuilder, secondBuilder] : [firstBuilder];

  return {
    from: vi.fn(() => {
      const builder = builders[Math.min(callCount, builders.length - 1)];
      callCount += 1;
      return builder;
    }),
  };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('getUserProfile', () => {
  it('returns the trusted profile for the signed-in user', async () => {
    const builder = createQueryMock([
      { id: USER_ID, role: 'steward', community_id: 'community-a', organisation_id: null },
    ]);
    const supabase = createSupabaseMock(builder);

    const profile = await getUserProfile(supabase as never, USER_ID);

    expect(profile).toEqual<UserProfile>({
      id: USER_ID,
      role: 'steward',
      communityId: 'community-a',
      organisationId: null,
    });
    expect(builder.eq).toHaveBeenCalledWith('id', USER_ID);
  });

  it('returns null when the profile is missing', async () => {
    const supabase = createSupabaseMock(createQueryMock(null));

    const profile = await getUserProfile(supabase as never, USER_ID);

    expect(profile).toBeNull();
  });

  it('returns null when the database query fails', async () => {
    const supabase = createSupabaseMock(
      createQueryMock(null, { message: 'database error' }),
    );

    const profile = await getUserProfile(supabase as never, USER_ID);

    expect(profile).toBeNull();
  });
});

describe('ensureUserProfile', () => {
  it('returns the existing profile without inserting on repeated logins', async () => {
    const builder = createQueryMock([
      { id: USER_ID, role: 'admin', community_id: null, organisation_id: null },
    ]);
    const insert = vi.fn();
    builder.insert = insert;
    const supabase = createSupabaseMock(builder);

    const profile = await ensureUserProfile(supabase as never, USER_ID);

    expect(profile?.role).toBe('admin');
    expect(insert).not.toHaveBeenCalled();
  });

  it('inserts a default user-role profile on first login', async () => {
    const missingBuilder = createQueryMock(null);
    const insertBuilder = createQueryMock([
      { id: USER_ID, role: 'user', community_id: null, organisation_id: null },
    ]);
    const insert = vi.fn().mockResolvedValue({ error: null });
    insertBuilder.insert = insert;
    const supabase = createSupabaseMock(missingBuilder, insertBuilder);

    const profile = await ensureUserProfile(supabase as never, USER_ID);

    expect(profile?.role).toBe('user');
    expect(profile?.communityId).toBeNull();
    expect(profile?.organisationId).toBeNull();
    expect(insert).toHaveBeenCalledWith({ id: USER_ID, role: 'user' });
  });

  it('re-reads instead of failing when the insert conflicts with an existing profile', async () => {
    const missingBuilder = createQueryMock(null);
    const conflictBuilder = createQueryMock([
      { id: USER_ID, role: 'ngo', community_id: null, organisation_id: 'org-a' },
    ]);
    const insert = vi.fn().mockResolvedValue({ error: { message: 'duplicate key' } });
    conflictBuilder.insert = insert;
    const supabase = createSupabaseMock(missingBuilder, conflictBuilder);

    const profile = await ensureUserProfile(supabase as never, USER_ID);

    expect(profile?.role).toBe('ngo');
  });

  it('returns null when the insert fails and no profile exists', async () => {
    const missingBuilder = createQueryMock(null);
    const failedBuilder = createQueryMock(null);
    const insert = vi.fn().mockResolvedValue({ error: { message: 'insert failed' } });
    failedBuilder.insert = insert;
    const supabase = createSupabaseMock(missingBuilder, failedBuilder);

    const profile = await ensureUserProfile(supabase as never, USER_ID);

    expect(profile).toBeNull();
  });
});

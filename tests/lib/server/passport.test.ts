/**
 * Tests for learning passport server functions.
 */
import { describe, expect, it, vi } from 'vitest';

import { createMissionForSteward } from '../../../src/lib/server/passport';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const STEWARD_PROFILE: UserProfile = {
	id: '30000000-0000-4000-8000-000000000001',
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000001',
	organisationId: null,
};

function createSupabaseInsertMock(result: { error: unknown }) {
	const insert = vi.fn().mockResolvedValue(result);
	const from = vi.fn().mockReturnValue({ insert });
	return { supabase: { from }, insert, from };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('createMissionForSteward', () => {
	it('creates a pending mission for the steward linked community', async () => {
		const { supabase, from, insert } = createSupabaseInsertMock({ error: null });

		const result = await createMissionForSteward(supabase as never, STEWARD_PROFILE, {
			title: 'Visit a heritage site',
			description: 'Learn about local heritage.',
			completionCriteria: 'Visit with a steward and discuss what you learned.',
			stampLabel: 'Heritage Explorer',
		});

		expect(from).toHaveBeenCalledWith('missions');
		expect(insert).toHaveBeenCalledWith({
			title: 'Visit a heritage site',
			description: 'Learn about local heritage.',
			completion_criteria: 'Visit with a steward and discuss what you learned.',
			required_action: 'Visit with a steward and discuss what you learned.',
			stamp_label: 'Heritage Explorer',
			community_id: '10000000-0000-4000-8000-000000000001',
			status: 'pending',
			created_by: '30000000-0000-4000-8000-000000000001',
		});
		expect(result).toEqual({ ok: true, message: 'Mission submitted for admin review.' });
	});

	it('rejects a non-steward account', async () => {
		const { supabase, insert } = createSupabaseInsertMock({ error: null });
		const userProfile: UserProfile = {
			...STEWARD_PROFILE,
			role: 'user',
			communityId: null,
		};

		const result = await createMissionForSteward(supabase as never, userProfile, {
			title: 'Visit a heritage site',
			description: 'Learn about local heritage.',
			completionCriteria: 'Visit with a steward.',
			stampLabel: 'Heritage Explorer',
		});

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Only a steward linked to a community can create missions.',
		});
	});

	it('rejects a steward who is not linked to a community', async () => {
		const { supabase, insert } = createSupabaseInsertMock({ error: null });
		const unlinkedSteward: UserProfile = {
			...STEWARD_PROFILE,
			communityId: null,
		};

		const result = await createMissionForSteward(supabase as never, unlinkedSteward, {
			title: 'Visit a heritage site',
			description: 'Learn about local heritage.',
			completionCriteria: 'Visit with a steward.',
			stampLabel: 'Heritage Explorer',
		});

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Only a steward linked to a community can create missions.',
		});
	});

	it('returns a clear error when the mission cannot be saved', async () => {
		const { supabase } = createSupabaseInsertMock({ error: { message: 'db error' } });

		const result = await createMissionForSteward(supabase as never, STEWARD_PROFILE, {
			title: 'Visit a heritage site',
			description: 'Learn about local heritage.',
			completionCriteria: 'Visit with a steward.',
			stampLabel: 'Heritage Explorer',
		});

		expect(result).toEqual({
			ok: false,
			message: 'We could not create the mission. Please try again.',
		});
	});
});

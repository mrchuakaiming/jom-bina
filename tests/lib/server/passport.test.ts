/**
 * Tests for learning passport server functions.
 */
import { describe, expect, it, vi } from 'vitest';

import { awardStampByQrToken, createMissionForSteward, reviewMission } from '../../../src/lib/server/passport';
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

function createSupabaseUpdateMock(result: { error: unknown }) {	const eqStatus = vi.fn().mockResolvedValue(result);
	const eqId = vi.fn().mockReturnValue({ eq: eqStatus });
	const update = vi.fn().mockReturnValue({ eq: eqId });
	const from = vi.fn().mockReturnValue({ update });
	return { supabase: { from }, from, update, eqId, eqStatus };
}

describe('reviewMission', () => {
	const adminProfile: UserProfile = {
		...STEWARD_PROFILE,
		id: '40000000-0000-4000-8000-000000000001',
		role: 'admin',
		communityId: null,
	};

	it('approves a pending mission when the admin reviews it', async () => {
		const { supabase, from, update, eqId, eqStatus } = createSupabaseUpdateMock({ error: null });

		const result = await reviewMission(supabase as never, adminProfile, 'mission-1', 'approved');

		expect(from).toHaveBeenCalledWith('missions');
		expect(update).toHaveBeenCalledWith(expect.objectContaining({
			status: 'approved',
			reviewed_by: adminProfile.id,
		}));
		expect(eqId).toHaveBeenCalledWith('id', 'mission-1');
		expect(eqStatus).toHaveBeenCalledWith('status', 'pending');
		expect(result).toEqual({ ok: true, message: 'Mission approved.' });
	});

	it('rejects a pending mission when the admin gives a reason', async () => {
		const { supabase, update } = createSupabaseUpdateMock({ error: null });

		const result = await reviewMission(supabase as never, adminProfile, 'mission-2', 'rejected', 'Please add clearer completion steps.');

		expect(update).toHaveBeenCalledWith(expect.objectContaining({
			status: 'rejected',
			review_comment: 'Please add clearer completion steps.',
		}));
		expect(result).toEqual({ ok: true, message: 'Mission rejected.' });
	});

	it('asks for a reason before rejecting a mission', async () => {
		const { supabase, from } = createSupabaseUpdateMock({ error: null });

		const result = await reviewMission(supabase as never, adminProfile, 'mission-2', 'rejected', '   ');

		expect(from).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Please add a reason when rejecting a mission.' });
	});

	it('rejects a non-admin account', async () => {
		const { supabase, from } = createSupabaseUpdateMock({ error: null });
		const userProfile: UserProfile = { ...STEWARD_PROFILE, role: 'user', communityId: null };

		const result = await reviewMission(supabase as never, userProfile, 'mission-1', 'approved');

		expect(from).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Only admins can review missions.' });
	});
});
describe('awardStampByQrToken', () => {
	function createAwardSupabaseMock(options: {
		qrResult: { data: unknown; error: unknown };
		mission?: { data: unknown; error: unknown };
		insertResult?: { error: unknown };
	}) {
		const insert = vi.fn().mockResolvedValue(options.insertResult ?? { error: null });
		const eqMissionId = vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue(options.mission ?? { data: null, error: { message: 'missing' } }) });
		const select = vi.fn().mockReturnValue({ eq: eqMissionId });
		const from = vi.fn((table: string) => (table === 'mission_stamps' ? { insert } : { select }));
		const rpc = vi.fn().mockResolvedValue(options.qrResult);
		return { supabase: { rpc, from }, rpc, from, insert, select };
	}

	it('awards a stamp for a valid QR token and approved mission', async () => {
		const { supabase, rpc, from, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'approved' }, error: null },
			insertResult: { error: null },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE.id, 'qr-token', 'mission-1');

		expect(rpc).toHaveBeenCalledWith('resolve_passport_qr', { target_qr_token: 'qr-token' });
		expect(from).toHaveBeenCalledWith('mission_stamps');
		expect(insert).toHaveBeenCalledWith({
			mission_id: 'mission-1',
			user_id: '20000000-0000-4000-8000-000000000001',
			awarded_by: STEWARD_PROFILE.id,
		});
		expect(result).toEqual({ ok: true, message: 'Stamp awarded successfully.' });
	});

	it('rejects an invalid QR token', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [], error: null },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE.id, 'bad-token', 'mission-1');

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'This QR code is not valid. Please check and try again.' });
	});

	it('rejects an unpublished (pending) mission', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'pending' }, error: null },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE.id, 'qr-token', 'mission-1');

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'This mission is not approved yet, so no stamp can be awarded.',
		});
	});

	it('reports an already-awarded stamp instead of duplicating', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'approved' }, error: null },
			insertResult: { error: { code: '23505', message: 'duplicate key' } },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE.id, 'qr-token', 'mission-1');

		expect(result).toEqual({ ok: false, message: 'This stamp was already awarded to this user.' });
	});

	it('returns a clear error when the stamp cannot be saved', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'approved' }, error: null },
			insertResult: { error: { code: '42501', message: 'rls' } },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE.id, 'qr-token', 'mission-1');

		expect(result).toEqual({ ok: false, message: 'We could not award the stamp. Please try again.' });
	});
});

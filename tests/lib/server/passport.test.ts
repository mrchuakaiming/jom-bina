/**
 * Tests for learning passport server functions.
 */
import { describe, expect, it, vi } from 'vitest';

import {
	awardStampByQrToken,
	createMissionForSteward,
	deleteMissionAsAdmin,
	loadAdminMissions,
	loadPassportData,
	loadPassportMissions,
	loadStewardMissions,
	loadStewardAwardableMissions,
	MISSION_TYPES,
	resetMissionProgress,
	reviewMission,
	reviewMissionSuggestion,
	startMission,
	submitMissionSuggestion,
	updateMissionAsAdmin,
} from '../../../src/lib/server/passport';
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
			missionType: 'place visit',
			description: 'Learn about local heritage.',
			completionCriteria: 'Visit with a steward and discuss what you learned.',
			stampLabel: 'Heritage Explorer',
		});

		expect(from).toHaveBeenCalledWith('missions');
		expect(insert).toHaveBeenCalledWith({
			title: 'Visit a heritage site',
			mission_type: 'place visit',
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
			missionType: 'place visit',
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
			missionType: 'place visit',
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

	it('rejects a mission type outside the supported set', async () => {
		const { supabase, insert } = createSupabaseInsertMock({ error: null });

		const result = await createMissionForSteward(supabase as never, STEWARD_PROFILE, {
			title: 'Try a traditional dish',
			missionType: 'extreme sports' as (typeof MISSION_TYPES)[number],
			description: 'Taste a traditional dish.',
			completionCriteria: 'Try the dish with a steward.',
			stampLabel: 'Food Taster',
		});

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Please choose a mission type from the list.' });
	});

	it('returns a clear error when the mission cannot be saved', async () => {
		const { supabase } = createSupabaseInsertMock({ error: { message: 'db error' } });

		const result = await createMissionForSteward(supabase as never, STEWARD_PROFILE, {
			title: 'Visit a heritage site',
			missionType: 'place visit',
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
	function createAdminUpdateCountMock(result: { error: unknown; count: number }) {
		const eq = vi.fn().mockResolvedValue(result);
		const update = vi.fn().mockReturnValue({ eq });
		const from = vi.fn().mockReturnValue({ update });
		return { supabase: { from }, from, update, eq };
	}

	describe('updateMissionAsAdmin', () => {
		it('edits a mission immediately without changing its verification status', async () => {
			const { supabase, from, update, eq } = createAdminUpdateCountMock({ error: null, count: 1 });

			const result = await updateMissionAsAdmin(supabase as never, adminProfile, 'mission-1', {
				title: 'Visit a heritage site',
				missionType: 'place visit',
				description: 'Learn about local heritage.',
				completionCriteria: 'Visit with a steward.',
				stampLabel: 'Heritage Explorer',
			});

			expect(from).toHaveBeenCalledWith('missions');
		// The admin's verified edit discards any pending steward suggestion
		// rather than leaving it to be applied on top of the new content.
		expect(update).toHaveBeenCalledWith(
			expect.objectContaining({
				title: 'Visit a heritage site',
				mission_type: 'place visit',
				description: 'Learn about local heritage.',
				completion_criteria: 'Visit with a steward.',
				required_action: 'Visit with a steward.',
				stamp_label: 'Heritage Explorer',
				suggestion_status: null,
				suggestion_kind: null,
			}),
			{ count: 'exact' },
		);
		eq !== undefined && expect(eq).toHaveBeenCalledWith('id', 'mission-1');
			expect(result).toEqual({ ok: true, message: 'Mission updated.' });
		});

		it('rejects a steward trying to edit a mission directly', async () => {
			const { supabase, from } = createAdminUpdateCountMock({ error: null, count: 1 });

			const result = await updateMissionAsAdmin(supabase as never, STEWARD_PROFILE, 'mission-1', {
				title: 'Visit a heritage site',
				missionType: 'place visit',
				description: 'Learn about local heritage.',
				completionCriteria: 'Visit with a steward.',
				stampLabel: 'Heritage Explorer',
			});

			expect(from).not.toHaveBeenCalled();
			expect(result).toEqual({ ok: false, message: 'Only admins can edit missions.' });
		});

		it('rejects a mission type outside the supported set', async () => {
			const { supabase, from } = createAdminUpdateCountMock({ error: null, count: 1 });

			const result = await updateMissionAsAdmin(supabase as never, adminProfile, 'mission-1', {
				title: 'Visit a heritage site',
				missionType: 'extreme sports' as (typeof MISSION_TYPES)[number],
				description: 'Learn about local heritage.',
				completionCriteria: 'Visit with a steward.',
				stampLabel: 'Heritage Explorer',
			});

			expect(from).not.toHaveBeenCalled();
			expect(result).toEqual({ ok: false, message: 'Please choose a mission type from the list.' });
		});

		it('reports a mission that no longer exists', async () => {
			const { supabase } = createAdminUpdateCountMock({ error: null, count: 0 });

			const result = await updateMissionAsAdmin(supabase as never, adminProfile, 'missing-mission', {
				title: 'Visit a heritage site',
				missionType: 'place visit',
				description: 'Learn about local heritage.',
				completionCriteria: 'Visit with a steward.',
				stampLabel: 'Heritage Explorer',
			});

			expect(result).toEqual({ ok: false, message: 'That mission no longer exists.' });
		});

		it('returns a clear error when the mission cannot be updated', async () => {
			const { supabase } = createAdminUpdateCountMock({ error: { message: 'db error' }, count: 0 });

			const result = await updateMissionAsAdmin(supabase as never, adminProfile, 'mission-1', {
				title: 'Visit a heritage site',
				missionType: 'place visit',
				description: 'Learn about local heritage.',
				completionCriteria: 'Visit with a steward.',
				stampLabel: 'Heritage Explorer',
			});

			expect(result).toEqual({
				ok: false,
				message: 'We could not update the mission. Please try again.',
			});
		});
	});

	describe('deleteMissionAsAdmin', () => {
		function createSupabaseDeleteMock(result: { error: unknown; count: number }) {
			const eq = vi.fn().mockResolvedValue(result);
			const del = vi.fn().mockReturnValue({ eq });
			const from = vi.fn().mockReturnValue({ delete: del });
			return { supabase: { from }, from, del, eq };
		}

		it('deletes a mission regardless of community or status', async () => {
			const { supabase, from, del, eq } = createSupabaseDeleteMock({ error: null, count: 1 });

			const result = await deleteMissionAsAdmin(supabase as never, adminProfile, 'mission-1');

			expect(from).toHaveBeenCalledWith('missions');
			expect(del).toHaveBeenCalledWith({ count: 'exact' });
			expect(eq).toHaveBeenCalledWith('id', 'mission-1');
			expect(result).toEqual({ ok: true, message: 'Mission deleted.' });
		});

		it('rejects a steward trying to delete a mission directly', async () => {
			const { supabase, from } = createSupabaseDeleteMock({ error: null, count: 1 });

			const result = await deleteMissionAsAdmin(supabase as never, STEWARD_PROFILE, 'mission-1');

			expect(from).not.toHaveBeenCalled();
			expect(result).toEqual({ ok: false, message: 'Only admins can delete missions.' });
		});

		it('reports a mission that no longer exists', async () => {
			const { supabase } = createSupabaseDeleteMock({ error: null, count: 0 });

			const result = await deleteMissionAsAdmin(supabase as never, adminProfile, 'missing-mission');

			expect(result).toEqual({ ok: false, message: 'That mission no longer exists.' });
		});

		it('returns a clear error when the mission cannot be deleted', async () => {
			const { supabase } = createSupabaseDeleteMock({ error: { message: 'db error' }, count: 0 });

			const result = await deleteMissionAsAdmin(supabase as never, adminProfile, 'mission-1');

			expect(result).toEqual({
				ok: false,
				message: 'We could not delete the mission. Please try again.',
			});
		});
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
			mission: { data: { id: 'mission-1', status: 'approved', community_id: STEWARD_PROFILE.communityId }, error: null },
			insertResult: { error: null },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE, 'qr-token', 'mission-1');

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

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE, 'bad-token', 'mission-1');

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'This QR code is not valid. Please check and try again.' });
	});

	it('rejects an unpublished (pending) mission', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'pending', community_id: STEWARD_PROFILE.communityId }, error: null },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE, 'qr-token', 'mission-1');

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'This mission is not approved yet, so no stamp can be awarded.',
		});
	});

	it('reports an already-awarded stamp instead of duplicating', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'approved', community_id: STEWARD_PROFILE.communityId }, error: null },
			insertResult: { error: { code: '23505', message: 'duplicate key' } },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE, 'qr-token', 'mission-1');

		expect(result).toEqual({ ok: false, message: 'This stamp was already awarded to this user.' });
	});

	it('returns a clear error when the stamp cannot be saved', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'approved', community_id: STEWARD_PROFILE.communityId }, error: null },
			insertResult: { error: { code: '42501', message: 'rls' } },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE, 'qr-token', 'mission-1');

		expect(result).toEqual({ ok: false, message: 'We could not award the stamp. Please try again.' });
	});

	it('rejects a mission from another community', async () => {
		const { supabase, insert } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
			mission: { data: { id: 'mission-1', status: 'approved', community_id: '10000000-0000-4000-8000-000000000099' }, error: null },
		});

		const result = await awardStampByQrToken(supabase as never, STEWARD_PROFILE, 'qr-token', 'mission-1');

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'You can only award stamps for missions belonging to your own community.',
		});
	});

	it('rejects a steward without a linked community', async () => {
		const { supabase, insert, rpc } = createAwardSupabaseMock({
			qrResult: { data: [{ user_id: '20000000-0000-4000-8000-000000000001' }], error: null },
		});
		const unlinkedSteward: UserProfile = { ...STEWARD_PROFILE, communityId: null };

		const result = await awardStampByQrToken(supabase as never, unlinkedSteward, 'qr-token', 'mission-1');

		expect(rpc).not.toHaveBeenCalled();
		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Only a steward linked to a community can award stamps.',
		});
	});
});

describe('loadPassportData', () => {
	function createPassportSupabaseMock(
		stamps: Array<{ mission_id: string; earned_at: string }>,
		startedMissionIds: string[] = [],
	) {
		const stampData = Promise.resolve({ data: stamps, error: null });
		const eqUserId = vi.fn().mockReturnValue({ then: stampData.then.bind(stampData) });
		const selectStamps = vi.fn().mockReturnValue({ eq: eqUserId });
		const missionData = Promise.resolve({
			data: [
				{
					id: 'mission-1',
					title: 'Visit a heritage site',
					description: 'Learn about local heritage.',
					completion_criteria: 'Visit with a steward.',
					stamp_label: 'Heritage Explorer',
					communities: { name: 'Mah Meri' },
				},
				{
					id: 'mission-2',
					title: 'Learn a traditional craft',
					description: 'Learn about a traditional craft.',
					completion_criteria: 'Complete a craft activity.',
					stamp_label: 'Craft Learner',
					communities: [{ name: 'Semai' }],
				},
			],
			error: null,
		});
		const progressData = Promise.resolve({
			data: startedMissionIds.map((mission_id) => ({ mission_id })),
			error: null,
		});
		const eqProgress = vi.fn().mockReturnValue({ then: progressData.then.bind(progressData) });
		const selectProgress = vi.fn().mockReturnValue({ eq: eqProgress });
		const qrData = Promise.resolve({ data: { qr_token: 'qr-token-123' }, error: null });
		const from = vi.fn((table: string) => {
			if (table === 'user_profiles') {
				return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ maybeSingle: () => qrData }) }) };
			}
			if (table === 'mission_stamps') {
				return { select: selectStamps };
			}
			if (table === 'mission_progress') {
				return { select: selectProgress };
			}
			return { select: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ order: () => missionData }) }) };
		});
		return { supabase: { from }, from };
	}

	it('marks earned missions with earn dates and counts progress', async () => {
		const { supabase, from } = createPassportSupabaseMock([
			{ mission_id: 'mission-1', earned_at: '2026-12-01T10:00:00.000Z' },
		]);

		const passport = await loadPassportData(supabase as never, STEWARD_PROFILE);

		expect(from).toHaveBeenCalledWith('mission_stamps');
		expect(passport.earnedCount).toBe(1);
		expect(passport.totalCount).toBe(2);
		expect(passport.qrToken).toBe('qr-token-123');
		const earned = passport.missions.find((mission) => mission.id === 'mission-1');
		expect(earned?.progressStatus).toBe('completed');
		expect(earned?.earnedAt).toBe('2026-12-01T10:00:00.000Z');
		const unearned = passport.missions.find((mission) => mission.id === 'mission-2');
		expect(unearned?.progressStatus).toBe('not_started');
		expect(unearned?.earnedAt).toBeNull();
	});

	it('marks a started mission as in progress', async () => {
		const { supabase } = createPassportSupabaseMock([], ['mission-2']);

		const missions = await loadPassportMissions(supabase as never, STEWARD_PROFILE);

		const started = missions.find((mission) => mission.id === 'mission-2');
		expect(started?.progressStatus).toBe('in_progress');
		const other = missions.find((mission) => mission.id === 'mission-1');
		expect(other?.progressStatus).toBe('not_started');
	});

	it('returns zero progress for a new user with no stamps', async () => {
		const { supabase } = createPassportSupabaseMock([]);

		const passport = await loadPassportData(supabase as never, STEWARD_PROFILE);

		expect(passport.earnedCount).toBe(0);
		expect(passport.totalCount).toBe(2);
		for (const mission of passport.missions) {
			expect(mission.progressStatus).toBe('not_started');
			expect(mission.earnedAt).toBeNull();
		}
	});
});

describe('startMission', () => {
	function createUpsertMock(result: { error: unknown }) {
		const upsert = vi.fn().mockResolvedValue(result);
		const from = vi.fn().mockReturnValue({ upsert });
		return { supabase: { from }, from, upsert };
	}

	it('stores in progress for the signed-in account', async () => {
		const { supabase, from, upsert } = createUpsertMock({ error: null });

		const result = await startMission(supabase as never, STEWARD_PROFILE, 'mission-2');

		expect(from).toHaveBeenCalledWith('mission_progress');
		expect(upsert).toHaveBeenCalledWith(
			{ mission_id: 'mission-2', user_id: STEWARD_PROFILE.id },
			{ onConflict: 'mission_id,user_id' },
		);
		expect(result).toEqual({ ok: true, message: 'Mission marked as in progress.' });
	});

	it('returns a clear error when the update fails', async () => {
		const { supabase } = createUpsertMock({ error: { message: 'db error' } });

		const result = await startMission(supabase as never, STEWARD_PROFILE, 'mission-2');

		expect(result).toEqual({ ok: false, message: 'We could not update the mission. Please try again.' });
	});
});

describe('resetMissionProgress', () => {
	function createDeleteMock(result: { error: unknown }) {
		const eqMission = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue(result) });
		const deleteOp = vi.fn().mockReturnValue({ eq: eqMission });
		const from = vi.fn().mockReturnValue({ delete: deleteOp });
		return { supabase: { from }, from, deleteOp, eqMission };
	}

	it('removes the progress record for the signed-in account', async () => {
		const { supabase, from, deleteOp, eqMission } = createDeleteMock({ error: null });

		const result = await resetMissionProgress(supabase as never, STEWARD_PROFILE, 'mission-2');

		expect(from).toHaveBeenCalledWith('mission_progress');
		expect(deleteOp).toHaveBeenCalled();
		expect(eqMission).toHaveBeenCalledWith('mission_id', 'mission-2');
		expect(result).toEqual({ ok: true, message: 'Mission marked as not started.' });
	});

	it('returns a clear error when the delete fails', async () => {
		const { supabase } = createDeleteMock({ error: { message: 'db error' } });

		const result = await resetMissionProgress(supabase as never, STEWARD_PROFILE, 'mission-2');

		expect(result).toEqual({ ok: false, message: 'We could not update the mission. Please try again.' });
	});
});

describe('loadStewardAwardableMissions', () => {
	function createAwardableSupabaseMock() {
		const missionData = Promise.resolve({
			data: [
				{
					id: 'mission-1',
					title: 'Visit a heritage site',
					mission_type: 'place visit',
					description: 'Learn about local heritage.',
					completion_criteria: 'Visit with a steward.',
					stamp_label: 'Heritage Explorer',
					communities: { name: 'Mah Meri' },
				},
			],
			error: null,
		});
		const eqCommunity = vi.fn().mockReturnValue({ order: () => missionData });
		const eqStatus = vi.fn().mockReturnValue({ eq: eqCommunity });
		const select = vi.fn().mockReturnValue({ eq: eqStatus });
		const from = vi.fn().mockReturnValue({ select });
		return { supabase: { from }, from, select, eqStatus, eqCommunity };
	}

	it('lists only the steward community approved missions', async () => {
		const { supabase, from, eqStatus, eqCommunity } = createAwardableSupabaseMock();

		const missions = await loadStewardAwardableMissions(supabase as never, STEWARD_PROFILE);

		expect(from).toHaveBeenCalledWith('missions');
		expect(eqStatus).toHaveBeenCalledWith('status', 'approved');
		expect(eqCommunity).toHaveBeenCalledWith('community_id', STEWARD_PROFILE.communityId);
		expect(missions).toHaveLength(1);
		expect(missions[0]?.title).toBe('Visit a heritage site');
		expect(missions[0]?.missionType).toBe('Place Visit');
		expect(missions[0]?.communityName).toBe('Mah Meri');
	});

	it('throws for a steward without a linked community', async () => {
		const { supabase, from } = createAwardableSupabaseMock();
		const unlinkedSteward: UserProfile = { ...STEWARD_PROFILE, communityId: null };

		await expect(
			loadStewardAwardableMissions(supabase as never, unlinkedSteward),
		).rejects.toThrow('Only a steward linked to a community can award stamps.');
		expect(from).not.toHaveBeenCalled();
	});
});

describe('loadStewardMissions', () => {
	function createStewardMissionsMock(result: { data: unknown; error: unknown }) {
		const order = vi.fn().mockResolvedValue(result);
		const eqCommunity = vi.fn().mockReturnValue({ order });
		const from = vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ eq: eqCommunity }) });
		return { supabase: { from }, from, eqCommunity };
	}

	it('returns submitted missions with review status and suggestion state for the steward community', async () => {
		const { supabase, eqCommunity } = createStewardMissionsMock({
			data: [
				{
					id: 'mission-1',
					title: 'Learn a dance',
					status: 'pending',
					review_comment: null,
					created_at: '2026-12-07T09:00:00.000Z',
					suggestion_kind: 'edit',
					suggestion_status: 'pending',
					suggested_title: 'Learn the Zapin dance',
					suggested_mission_type: 'dance',
					suggested_description: 'Learn about the dance.',
					suggested_completion_criteria: 'Perform the steps with a steward.',
					suggested_stamp_label: 'Dance Learner',
					suggestion_review_comment: null,
				},
				{
					id: 'mission-2',
					title: 'Try a traditional dish',
					status: 'approved',
					review_comment: null,
					created_at: '2026-12-06T09:00:00.000Z',
					suggestion_kind: null,
					suggestion_status: null,
					suggested_title: null,
					suggested_mission_type: null,
					suggested_description: null,
					suggested_completion_criteria: null,
					suggested_stamp_label: null,
					suggestion_review_comment: null,
				},
			],
			error: null,
		});

		const missions = await loadStewardMissions(supabase as never, STEWARD_PROFILE);

		expect(eqCommunity).toHaveBeenCalledWith('community_id', STEWARD_PROFILE.communityId);
		expect(missions).toHaveLength(2);
		expect(missions[0]?.status).toBe('pending');
		expect(missions[0]?.reviewComment).toBeNull();
		expect(missions[0]?.suggestion).toEqual({
			kind: 'edit',
			status: 'pending',
			title: 'Learn the Zapin dance',
			missionType: 'dance',
			description: 'Learn about the dance.',
			completionCriteria: 'Perform the steps with a steward.',
			stampLabel: 'Dance Learner',
			reviewComment: null,
		});
		expect(missions[1]?.suggestion).toBeNull();
	});

	it('throws instead of returning an empty list when the query fails', async () => {
		const { supabase } = createStewardMissionsMock({
			data: null,
			error: { message: 'column does not exist' },
		});

		await expect(loadStewardMissions(supabase as never, STEWARD_PROFILE)).rejects.toThrow(
			'Unable to load submitted missions.'
		);
	});

	it('returns an empty list for a steward without a linked community', async () => {
		const { supabase } = createStewardMissionsMock({ data: [], error: null });
		const unlinkedSteward: UserProfile = { ...STEWARD_PROFILE, communityId: null };

		const missions = await loadStewardMissions(supabase as never, unlinkedSteward);

		expect(missions).toEqual([]);
	});
});

describe('submitMissionSuggestion', () => {
	const EDIT_INPUT = {
		kind: 'edit' as const,
		title: 'Learn the Zapin dance',
		missionType: 'dance' as (typeof MISSION_TYPES)[number],
		description: 'Learn about the dance.',
		completionCriteria: 'Perform the steps with a steward.',
		stampLabel: 'Dance Learner',
	};

	function createRpcMock(result: { error: unknown }) {
		const rpc = vi.fn().mockResolvedValue(result);
		return { supabase: { rpc }, rpc };
	}

	it('submits an edit suggestion without changing the published mission', async () => {
		const { supabase, rpc } = createRpcMock({ error: null });

		const result = await submitMissionSuggestion(supabase as never, STEWARD_PROFILE, 'mission-1', EDIT_INPUT);

		expect(rpc).toHaveBeenCalledWith('suggest_mission_change', {
			p_mission_id: 'mission-1',
			p_suggested_kind: 'edit',
			p_suggested_title: 'Learn the Zapin dance',
			p_suggested_mission_type: 'dance',
			p_suggested_description: 'Learn about the dance.',
			p_suggested_completion_criteria: 'Perform the steps with a steward.',
			p_suggested_stamp_label: 'Dance Learner',
		});
		expect(result).toEqual({ ok: true, message: 'Edit suggestion submitted for admin review.' });
	});

	it('submits a deletion suggestion with no proposed content', async () => {
		const { supabase, rpc } = createRpcMock({ error: null });

		const result = await submitMissionSuggestion(supabase as never, STEWARD_PROFILE, 'mission-1', {
			...EDIT_INPUT,
			kind: 'delete',
		});

		expect(rpc).toHaveBeenCalledWith('suggest_mission_change', {
			p_mission_id: 'mission-1',
			p_suggested_kind: 'delete',
			p_suggested_title: null,
			p_suggested_mission_type: null,
			p_suggested_description: null,
			p_suggested_completion_criteria: null,
			p_suggested_stamp_label: null,
		});
		expect(result).toEqual({ ok: true, message: 'Deletion suggestion submitted for admin review.' });
	});

	it('rejects a non-steward account', async () => {
		const { supabase, rpc } = createRpcMock({ error: null });
		const userProfile: UserProfile = { ...STEWARD_PROFILE, role: 'user', communityId: null };

		const result = await submitMissionSuggestion(supabase as never, userProfile, 'mission-1', EDIT_INPUT);

		expect(rpc).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Only a steward linked to a community can suggest mission changes.',
		});
	});

	it('rejects a mission type outside the supported set', async () => {
		const { supabase, rpc } = createRpcMock({ error: null });

		const result = await submitMissionSuggestion(supabase as never, STEWARD_PROFILE, 'mission-1', {
			...EDIT_INPUT,
			missionType: 'extreme sports' as (typeof MISSION_TYPES)[number],
		});

		expect(rpc).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Please choose a mission type from the list.' });
	});

	it('reports a second suggestion while one is already pending', async () => {
		const { supabase } = createRpcMock({ error: { message: 'This mission already has a pending suggestion' } });

		const result = await submitMissionSuggestion(supabase as never, STEWARD_PROFILE, 'mission-1', EDIT_INPUT);

		expect(result).toEqual({
			ok: false,
			message: 'This mission already has a pending suggestion. Please wait for the admin decision.',
		});
	});

	it('reports a steward suggesting for another community', async () => {
		const { supabase } = createRpcMock({ error: { message: 'Only the linked community steward can suggest changes to this mission' } });

		const result = await submitMissionSuggestion(supabase as never, STEWARD_PROFILE, 'mission-9', EDIT_INPUT);

		expect(result).toEqual({
			ok: false,
			message: 'You can only suggest changes for missions in your own community.',
		});
	});

	it('returns a clear error for an unexpected failure', async () => {
		const { supabase } = createRpcMock({ error: { message: 'connection reset' } });

		const result = await submitMissionSuggestion(supabase as never, STEWARD_PROFILE, 'mission-1', EDIT_INPUT);

		expect(result).toEqual({
			ok: false,
			message: 'We could not submit your suggestion. Please try again.',
		});
	});
});

describe('reviewMissionSuggestion', () => {
	const ADMIN_PROFILE: UserProfile = {
		id: '40000000-0000-4000-8000-000000000001',
		role: 'admin',
		communityId: null,
		organisationId: null,
	};

	function createReviewRpcMock(result: { error: unknown }) {
		const rpc = vi.fn().mockResolvedValue(result);
		return { supabase: { rpc }, rpc };
	}

	it('approves a pending suggestion through the database function', async () => {
		const { supabase, rpc } = createReviewRpcMock({ error: null });

		const result = await reviewMissionSuggestion(
			supabase as never,
			ADMIN_PROFILE,
			'mission-1',
			'approved',
		);

		expect(rpc).toHaveBeenCalledWith('review_mission_suggestion', {
			mission_id: 'mission-1',
			decision: 'approved',
			rejection_reason: null,
		});
		expect(result).toEqual({ ok: true, message: 'Suggestion approved and applied.' });
	});

	it('passes the reason when rejecting a suggestion', async () => {
		const { supabase, rpc } = createReviewRpcMock({ error: null });

		const result = await reviewMissionSuggestion(
			supabase as never,
			ADMIN_PROFILE,
			'mission-1',
			'rejected',
			'  The criteria are unclear.  ',
		);

		expect(rpc).toHaveBeenCalledWith('review_mission_suggestion', {
			mission_id: 'mission-1',
			decision: 'rejected',
			rejection_reason: 'The criteria are unclear.',
		});
		expect(result).toEqual({ ok: true, message: 'Suggestion rejected.' });
	});

	it('rejects a rejection attempt without a reason', async () => {
		const { supabase, rpc } = createReviewRpcMock({ error: null });

		const result = await reviewMissionSuggestion(
			supabase as never,
			ADMIN_PROFILE,
			'mission-1',
			'rejected',
			'   ',
		);

		expect(rpc).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Please add a reason when rejecting a suggestion.',
		});
	});

	it('rejects a non-admin review attempt', async () => {
		const { supabase, rpc } = createReviewRpcMock({ error: null });

		const result = await reviewMissionSuggestion(
			supabase as never,
			STEWARD_PROFILE,
			'mission-1',
			'approved',
		);

		expect(rpc).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Only admins can review mission suggestions.',
		});
	});

	it('reports a mission with no pending suggestion', async () => {
		const { supabase } = createReviewRpcMock({
			error: { message: 'This mission has no pending suggestion to review' },
		});

		const result = await reviewMissionSuggestion(
			supabase as never,
			ADMIN_PROFILE,
			'mission-1',
			'approved',
		);

		expect(result).toEqual({
			ok: false,
			message: 'This mission has no pending suggestion to review.',
		});
	});

	it('reports a mission that no longer exists', async () => {
		const { supabase } = createReviewRpcMock({
			error: { message: 'This mission does not exist' },
		});

		const result = await reviewMissionSuggestion(
			supabase as never,
			ADMIN_PROFILE,
			'missing-mission',
			'approved',
		);

		expect(result).toEqual({ ok: false, message: 'That mission no longer exists.' });
	});

	it('returns a clear error for an unexpected failure', async () => {
		const { supabase } = createReviewRpcMock({ error: { message: 'connection reset' } });

		const result = await reviewMissionSuggestion(
			supabase as never,
			ADMIN_PROFILE,
			'mission-1',
			'approved',
		);

		expect(result).toEqual({
			ok: false,
			message: 'We could not record this review. Please try again.',
		});
	});
});

describe('loadAdminMissions', () => {
	function createAdminMissionsMock(result: { data: unknown; error: unknown }) {
		const order = vi.fn().mockResolvedValue(result);
		const from = vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ order }) });
		return { supabase: { from }, from, order };
	}

	it('returns missions with their suggestion state for the review queue', async () => {
		const { supabase } = createAdminMissionsMock({
			data: [
				{
					id: 'mission-1',
					title: 'Learn a dance',
					mission_type: 'dance',
					description: 'Learn about the dance.',
					completion_criteria: 'Perform the steps with a steward.',
					stamp_label: 'Dance Learner',
					status: 'approved',
					suggestion_kind: 'edit',
					suggestion_status: 'pending',
					suggested_title: 'Learn the Zapin dance',
					suggested_mission_type: 'dance',
					suggested_description: 'Learn about the dance.',
					suggested_completion_criteria: 'Perform the steps with a steward.',
					suggested_stamp_label: 'Dance Learner',
					suggestion_review_comment: null,
					communities: { name: 'Mah Meri' },
				},
				{
					id: 'mission-2',
					title: 'Try a traditional dish',
					mission_type: 'traditional food',
					description: 'Taste a traditional dish.',
					completion_criteria: 'Try the dish with a steward.',
					stamp_label: 'Food Taster',
					status: 'approved',
					suggestion_kind: null,
					suggestion_status: null,
					suggested_title: null,
					suggested_mission_type: null,
					suggested_description: null,
					suggested_completion_criteria: null,
					suggested_stamp_label: null,
					suggestion_review_comment: null,
					communities: { name: 'Temuan' },
				},
			],
			error: null,
		});

		const missions = await loadAdminMissions(supabase as never);

		expect(missions).toHaveLength(2);
		expect(missions[0]?.suggestion).toEqual({
			kind: 'edit',
			status: 'pending',
			title: 'Learn the Zapin dance',
			missionType: 'dance',
			description: 'Learn about the dance.',
			completionCriteria: 'Perform the steps with a steward.',
			stampLabel: 'Dance Learner',
			reviewComment: null,
		});
		expect(missions[1]?.suggestion).toBeNull();
	});

	it('returns an empty list when the query fails', async () => {
		const { supabase } = createAdminMissionsMock({ data: null, error: { message: 'db error' } });

		const missions = await loadAdminMissions(supabase as never);

		expect(missions).toEqual([]);
	});
});

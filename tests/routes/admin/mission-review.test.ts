/**
 * Tests for the admin mission review actions.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { load, actions } from '../../../src/routes/admin/missions/+page.server';
import { requireSession, type AuthenticatedContext } from '../../../src/lib/server/protected-action';
import {
	deleteMissionAsAdmin,
	loadAdminMissions,
	reviewMission,
	reviewMissionSuggestion,
	updateMissionAsAdmin,
} from '../../../src/lib/server/passport';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const requireSessionMock = vi.fn<() => Promise<AuthenticatedContext>>();
vi.mock('../../../src/lib/server/protected-action', () => ({
	requireSession: () => requireSessionMock()
}));

const loadAdminMissionsMock = vi.fn();
vi.mock('../../../src/lib/server/passport', () => ({
	loadAdminMissions: (...args: unknown[]) => loadAdminMissionsMock(...args),
	deleteMissionAsAdmin: vi.fn(),
	reviewMission: vi.fn(),
	reviewMissionSuggestion: vi.fn(),
	updateMissionAsAdmin: vi.fn(),
	MISSION_TYPES: ['place visit', 'dance'],
	MISSION_TYPE_LABELS: { 'place visit': 'Place Visit', dance: 'Dance' },
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const MISSION_ID = '60000000-0000-4000-8000-000000000009';

const adminProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000006',
	role: 'admin',
	communityId: null,
	organisationId: null
};

function createEvent({
	profile,
	url = 'http://localhost/admin/missions',
	body
}: {
	profile: UserProfile | null;
	url?: string;
	body?: Record<string, string>;
}) {
	if (profile) {
		requireSessionMock.mockResolvedValue({ userId: profile.id, profile });
	} else {
		requireSessionMock.mockRejectedValue(Object.assign(new Error('redirect'), { status: 303 }));
	}

	const formData = new FormData();
	for (const [key, value] of Object.entries(
		body ?? { missionId: MISSION_ID, decision: 'approved' }
	)) {
		formData.set(key, value);
	}

	return {
		params: {},
		request: new Request(url, { method: 'POST', body: formData }),
		url: new URL(url),
		locals: {
			supabase: { from: vi.fn() }
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('admin missions load', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('redirects an unauthenticated admin page request to sign-in', async () => {
		await expect(load(createEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303
		});
	});

	it('redirects a non-admin account away from the review page', async () => {
		const stewardProfile: UserProfile = {
			id: '20000000-0000-4000-8000-000000000002',
			role: 'steward',
			communityId: '10000000-0000-4000-8000-000000000001',
			organisationId: null
		};

		await expect(load(createEvent({ profile: stewardProfile }) as never)).rejects.toMatchObject({
			status: 403
		});
		expect(loadAdminMissionsMock).not.toHaveBeenCalled();
	});

	it('loads missions in every verification status for an admin', async () => {
		loadAdminMissionsMock.mockResolvedValue([]);
		const result = (await load(createEvent({ profile: adminProfile }) as never)) as {
			missions: unknown[];
			missionTypes: Array<{ value: string; label: string }>;
		};

		expect(loadAdminMissionsMock).toHaveBeenCalledTimes(1);
		expect(result.missions).toEqual([]);
		expect(result.missionTypes).toEqual([
			{ value: 'place visit', label: 'Place Visit' },
			{ value: 'dance', label: 'Dance' }
		]);
	});
});

describe('admin mission review action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(reviewMission).mockResolvedValue({ ok: true, message: 'Mission approved.' });
	});

	it('approves a pending mission through the server module', async () => {
		const result = await actions.review(createEvent({ profile: adminProfile }) as never);

		expect(reviewMission).toHaveBeenCalledWith(
			expect.anything(),
			adminProfile,
			MISSION_ID,
			'approved',
			''
		);
		expect(result).toEqual({ ok: true, message: 'Mission approved.' });
	});

	it('passes the review comment when rejecting', async () => {
		vi.mocked(reviewMission).mockResolvedValue({ ok: true, message: 'Mission rejected.' });

		await actions.review(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'rejected', reviewComment: 'Add clearer steps.' }
			}) as never
		);

		expect(reviewMission).toHaveBeenCalledWith(
			expect.anything(),
			adminProfile,
			MISSION_ID,
			'rejected',
			'Add clearer steps.'
		);
	});

	it('rejects a non-admin review attempt', async () => {
		const userProfile: UserProfile = {
			id: '20000000-0000-4000-8000-000000000001',
			role: 'user',
			communityId: null,
			organisationId: null
		};

		const result = await actions.review(createEvent({ profile: userProfile }) as never);

		expect(reviewMission).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 403 });
	});

	it('rejects an unauthenticated review attempt', async () => {
		await expect(
			actions.review(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(reviewMission).not.toHaveBeenCalled();
	});

	it('fails with 400 when the mission ID is missing', async () => {
		const result = await actions.review(
			createEvent({ profile: adminProfile, body: { decision: 'approved' } }) as never
		);

		expect(reviewMission).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('fails with 400 when the decision is not approved or rejected', async () => {
		const result = await actions.review(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'maybe' }
			}) as never
		);

		expect(reviewMission).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});
});

describe('admin mission edit action', () => {
	const EDIT_BODY: Record<string, string> = {
		missionId: MISSION_ID,
		title: 'Visit a heritage site',
		missionType: 'place visit',
		description: 'Learn about local heritage.',
		completionCriteria: 'Visit with a steward.',
		stampLabel: 'Heritage Explorer'
	};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(updateMissionAsAdmin).mockResolvedValue({ ok: true, message: 'Mission updated.' });
	});

	it('edits a mission through the server module', async () => {
		const result = await actions.edit(
			createEvent({ profile: adminProfile, body: EDIT_BODY }) as never
		);

		expect(updateMissionAsAdmin).toHaveBeenCalledWith(
			expect.anything(),
			adminProfile,
			MISSION_ID,
			{
				title: 'Visit a heritage site',
				missionType: 'place visit',
				description: 'Learn about local heritage.',
				completionCriteria: 'Visit with a steward.',
				stampLabel: 'Heritage Explorer'
			}
		);
		expect(result).toEqual({ ok: true, message: 'Mission updated.' });
	});

	it('rejects a non-admin edit attempt', async () => {
		const userProfile: UserProfile = {
			id: '20000000-0000-4000-8000-000000000001',
			role: 'user',
			communityId: null,
			organisationId: null
		};

		const result = await actions.edit(
			createEvent({ profile: userProfile, body: EDIT_BODY }) as never
		);

		expect(updateMissionAsAdmin).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 403 });
	});

	it('rejects an unauthenticated edit attempt', async () => {
		await expect(
			actions.edit(createEvent({ profile: null, body: EDIT_BODY }) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(updateMissionAsAdmin).not.toHaveBeenCalled();
	});

	it('fails with 400 when a mission field is missing', async () => {
		const result = await actions.edit(
			createEvent({
				profile: adminProfile,
				body: { ...EDIT_BODY, title: '' }
			}) as never
		);

		expect(updateMissionAsAdmin).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('fails with 400 when the mission type is not in the supported set', async () => {
		const result = await actions.edit(
			createEvent({
				profile: adminProfile,
				body: { ...EDIT_BODY, missionType: 'extreme sports' }
			}) as never
		);

		expect(updateMissionAsAdmin).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});
});

describe('admin mission delete action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(deleteMissionAsAdmin).mockResolvedValue({ ok: true, message: 'Mission deleted.' });
	});

	it('deletes a mission through the server module using the id query parameter', async () => {
		const result = await actions.delete(
			createEvent({
				profile: adminProfile,
				url: `http://localhost/admin/missions?/delete&id=${MISSION_ID}`
			}) as never
		);

		expect(deleteMissionAsAdmin).toHaveBeenCalledWith(
			expect.anything(),
			adminProfile,
			MISSION_ID
		);
		expect(result).toEqual({ ok: true, message: 'Mission deleted.' });
	});

	it('rejects a non-admin delete attempt', async () => {
		const userProfile: UserProfile = {
			id: '20000000-0000-4000-8000-000000000001',
			role: 'user',
			communityId: null,
			organisationId: null
		};

		const result = await actions.delete(
			createEvent({
				profile: userProfile,
				url: `http://localhost/admin/missions?/delete&id=${MISSION_ID}`
			}) as never
		);

		expect(deleteMissionAsAdmin).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 403 });
	});

	it('rejects an unauthenticated delete attempt', async () => {
		await expect(
			actions.delete(
				createEvent({
					profile: null,
					url: `http://localhost/admin/missions?/delete&id=${MISSION_ID}`
				}) as never
			)
		).rejects.toMatchObject({ status: 303 });
		expect(deleteMissionAsAdmin).not.toHaveBeenCalled();
	});

	it('fails with 400 when the mission id is missing', async () => {
		const result = await actions.delete(
			createEvent({ profile: adminProfile }) as never
		);

		expect(deleteMissionAsAdmin).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});
});

describe('admin mission suggestion review action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(reviewMissionSuggestion).mockResolvedValue({
			ok: true,
			message: 'Suggestion approved and applied.',
		});
	});

	it('approves a pending suggestion through the server module', async () => {
		const result = await actions.reviewSuggestion(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'approved' }
			}) as never
		);

		expect(reviewMissionSuggestion).toHaveBeenCalledWith(
			expect.anything(),
			adminProfile,
			MISSION_ID,
			'approved',
			''
		);
		expect(result).toEqual({ ok: true, message: 'Suggestion approved and applied.' });
	});

	it('passes the rejection reason when rejecting a suggestion', async () => {
		vi.mocked(reviewMissionSuggestion).mockResolvedValue({
			ok: true,
			message: 'Suggestion rejected.',
		});

		await actions.reviewSuggestion(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'rejected', rejectionReason: 'The criteria are unclear.' }
			}) as never
		);

		expect(reviewMissionSuggestion).toHaveBeenCalledWith(
			expect.anything(),
			adminProfile,
			MISSION_ID,
			'rejected',
			'The criteria are unclear.'
		);
	});

	it('rejects a non-admin suggestion review attempt', async () => {
		const userProfile: UserProfile = {
			id: '20000000-0000-4000-8000-000000000001',
			role: 'user',
			communityId: null,
			organisationId: null
		};

		const result = await actions.reviewSuggestion(
			createEvent({
				profile: userProfile,
				body: { missionId: MISSION_ID, decision: 'approved' }
			}) as never
		);

		expect(reviewMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 403 });
	});

	it('rejects an unauthenticated suggestion review attempt', async () => {
		await expect(
			actions.reviewSuggestion(
				createEvent({
					profile: null,
					body: { missionId: MISSION_ID, decision: 'approved' }
				}) as never
			)
		).rejects.toMatchObject({ status: 303 });
		expect(reviewMissionSuggestion).not.toHaveBeenCalled();
	});

	it('fails with 400 when the mission ID is missing', async () => {
		const result = await actions.reviewSuggestion(
			createEvent({ profile: adminProfile, body: { decision: 'approved' } }) as never
		);

		expect(reviewMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('fails with 400 when the decision is not approved or rejected', async () => {
		const result = await actions.reviewSuggestion(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'maybe' }
			}) as never
		);

		expect(reviewMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('returns the failure result when the review cannot be recorded', async () => {
		vi.mocked(reviewMissionSuggestion).mockResolvedValue({
			ok: false,
			message: 'Please add a reason when rejecting a suggestion.',
		});

		const result = await actions.reviewSuggestion(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'rejected' }
			}) as never
		);

		expect(result).toMatchObject({ status: 400 });
	});
});

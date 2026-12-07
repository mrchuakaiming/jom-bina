/**
 * Tests for the admin mission review actions.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { load, actions } from '../../../src/routes/admin/missions/+page.server';
import { requireSession, type AuthenticatedContext } from '../../../src/lib/server/protected-action';
import { loadPendingMissions, reviewMission } from '../../../src/lib/server/passport';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const requireSessionMock = vi.fn<() => Promise<AuthenticatedContext>>();
vi.mock('../../../src/lib/server/protected-action', () => ({
	requireSession: () => requireSessionMock()
}));

const loadPendingMissionsMock = vi.fn();
vi.mock('../../../src/lib/server/passport', () => ({
	loadPendingMissions: (...args: unknown[]) => loadPendingMissionsMock(...args),
	reviewMission: vi.fn()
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
		expect(loadPendingMissionsMock).not.toHaveBeenCalled();
	});

	it('loads pending missions for an admin', async () => {
		loadPendingMissionsMock.mockResolvedValue([]);
		const result = (await load(createEvent({ profile: adminProfile }) as never)) as {
			pendingMissions: unknown[];
		};

		expect(loadPendingMissionsMock).toHaveBeenCalledTimes(1);
		expect(result.pendingMissions).toEqual([]);
	});
});

describe('admin mission review action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(reviewMission).mockResolvedValue({ ok: true, message: 'Mission approved.' });
	});

	it('approves a pending mission through the server module', async () => {
		const result = await actions.default(createEvent({ profile: adminProfile }) as never);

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

		await actions.default(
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

		const result = await actions.default(createEvent({ profile: userProfile }) as never);

		expect(reviewMission).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 403 });
	});

	it('rejects an unauthenticated review attempt', async () => {
		await expect(
			actions.default(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(reviewMission).not.toHaveBeenCalled();
	});

	it('fails with 400 when the mission ID is missing', async () => {
		const result = await actions.default(
			createEvent({ profile: adminProfile, body: { decision: 'approved' } }) as never
		);

		expect(reviewMission).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('fails with 400 when the decision is not approved or rejected', async () => {
		const result = await actions.default(
			createEvent({
				profile: adminProfile,
				body: { missionId: MISSION_ID, decision: 'maybe' }
			}) as never
		);

		expect(reviewMission).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});
});

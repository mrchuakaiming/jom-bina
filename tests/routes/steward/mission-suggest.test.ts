/**
 * Tests for the steward submitted missions page load and suggest action.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { load, actions } from '../../../src/routes/steward/missions/submitted/+page.server';
import { requireSession, type AuthenticatedContext } from '../../../src/lib/server/protected-action';
import {
	loadStewardMissions,
	MISSION_TYPES,
	submitMissionSuggestion,
} from '../../../src/lib/server/passport';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const requireSessionMock = vi.fn<() => Promise<AuthenticatedContext>>();
vi.mock('../../../src/lib/server/protected-action', () => ({
	requireSession: () => requireSessionMock()
}));

const loadStewardMissionsMock = vi.fn();
vi.mock('../../../src/lib/server/passport', () => ({
	loadStewardMissions: (...args: unknown[]) => loadStewardMissionsMock(...args),
	submitMissionSuggestion: vi.fn(),
	MISSION_TYPES: ['place visit', 'dance'],
	MISSION_TYPE_LABELS: { 'place visit': 'Place Visit', dance: 'Dance' }
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const MISSION_ID = '60000000-0000-4000-8000-000000000009';

const stewardProfile: UserProfile = {
	id: '30000000-0000-4000-8000-000000000001',
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000001',
	organisationId: null
};

const userProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

function createEvent({
	profile,
	url = 'http://localhost/steward/missions/submitted',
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
		body ?? { missionId: MISSION_ID, kind: 'delete' }
	)) {
		formData.set(key, value);
	}

	return {
		params: {},
		request: new Request(url, { method: 'POST', body: formData }),
		url: new URL(url),
		locals: {
			supabase: { from: vi.fn(), rpc: vi.fn() }
		}
	};
}

const EDIT_BODY: Record<string, string> = {
	missionId: MISSION_ID,
	kind: 'edit',
	title: 'Learn the Zapin dance',
	missionType: 'dance',
	description: 'Learn about the dance.',
	completionCriteria: 'Perform the steps with a steward.',
	stampLabel: 'Dance Learner'
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('steward submitted missions load', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(load(createEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303
		});
	});

	it('rejects a non-steward account', async () => {
		await expect(load(createEvent({ profile: userProfile }) as never)).rejects.toMatchObject({
			status: 403
		});
		expect(loadStewardMissionsMock).not.toHaveBeenCalled();
	});

	it('loads community missions and the mission types for an edit suggestion form', async () => {
		loadStewardMissionsMock.mockResolvedValue([]);

		const result = (await load(createEvent({ profile: stewardProfile }) as never)) as {
			missions: unknown[];
			missionTypes: Array<{ value: string; label: string }>;
		};

		expect(loadStewardMissionsMock).toHaveBeenCalledTimes(1);
		expect(result.missions).toEqual([]);
		expect(result.missionTypes).toEqual([
			{ value: 'place visit', label: 'Place Visit' },
			{ value: 'dance', label: 'Dance' }
		]);
	});

	it('returns a 500 when the mission list cannot be loaded', async () => {
		loadStewardMissionsMock.mockRejectedValue(new Error('database unavailable'));

		await expect(load(createEvent({ profile: stewardProfile }) as never)).rejects.toMatchObject({
			status: 500
		});
	});
});

describe('steward mission suggest action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(submitMissionSuggestion).mockResolvedValue({
			ok: true,
			message: 'Edit suggestion submitted for admin review.'
		});
	});

	it('submits an edit suggestion through the server module', async () => {
		const result = await actions.suggest(
			createEvent({ profile: stewardProfile, body: EDIT_BODY }) as never
		);

		expect(submitMissionSuggestion).toHaveBeenCalledWith(
			expect.anything(),
			stewardProfile,
			MISSION_ID,
			{
				kind: 'edit',
				title: 'Learn the Zapin dance',
				missionType: 'dance',
				description: 'Learn about the dance.',
				completionCriteria: 'Perform the steps with a steward.',
				stampLabel: 'Dance Learner'
			}
		);
		expect(result).toEqual({ ok: true, message: 'Edit suggestion submitted for admin review.' });
	});

	it('submits a deletion suggestion with empty content fields', async () => {
		vi.mocked(submitMissionSuggestion).mockResolvedValue({
			ok: true,
			message: 'Deletion suggestion submitted for admin review.'
		});

		const result = await actions.suggest(
			createEvent({ profile: stewardProfile }) as never
		);

		expect(submitMissionSuggestion).toHaveBeenCalledWith(
			expect.anything(),
			stewardProfile,
			MISSION_ID,
			{
				kind: 'delete',
				title: '',
				missionType: '',
				description: '',
				completionCriteria: '',
				stampLabel: ''
			}
		);
		expect(result).toEqual({ ok: true, message: 'Deletion suggestion submitted for admin review.' });
	});

	it('rejects a non-steward suggestion attempt', async () => {
		const result = await actions.suggest(
			createEvent({ profile: userProfile, body: EDIT_BODY }) as never
		);

		expect(submitMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 403 });
	});

	it('rejects an unauthenticated suggestion attempt', async () => {
		await expect(
			actions.suggest(createEvent({ profile: null, body: EDIT_BODY }) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(submitMissionSuggestion).not.toHaveBeenCalled();
	});

	it('fails with 400 when the mission id or kind is missing', async () => {
		const result = await actions.suggest(
			createEvent({ profile: stewardProfile, body: { kind: 'delete' } }) as never
		);

		expect(submitMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('fails with 400 when the kind is not edit or delete', async () => {
		const result = await actions.suggest(
			createEvent({ profile: stewardProfile, body: { ...EDIT_BODY, kind: 'destroy' } }) as never
		);

		expect(submitMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('fails with 400 when an edit suggestion is missing a field', async () => {
		const result = await actions.suggest(
			createEvent({ profile: stewardProfile, body: { ...EDIT_BODY, title: '' } }) as never
		);

		expect(submitMissionSuggestion).not.toHaveBeenCalled();
		expect(result).toMatchObject({ status: 400 });
	});

	it('returns the module failure when the suggestion is rejected', async () => {
		vi.mocked(submitMissionSuggestion).mockResolvedValue({
			ok: false,
			message: 'This mission already has a pending suggestion. Please wait for the admin decision.'
		});

		const result = await actions.suggest(
			createEvent({ profile: stewardProfile, body: EDIT_BODY }) as never
		);

		expect(result).toMatchObject({ status: 400 });
	});
});

/**
 * Tests for the steward festival edit action.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import { actions, load } from '../../../src/routes/steward/festivals/[id]/edit/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

vi.mock('#lib/server/repositories/festival-repository', async (importOriginal) => {
	const actual = await importOriginal<
		typeof import('../../../src/lib/server/repositories/festival-repository')
	>();

	return {
		...actual,
		getFestivalForManagement: vi.fn(),
		updateFestival: vi.fn()
	};
});

import {
	FestivalRepositoryError,
	getFestivalForManagement,
	updateFestival
} from '#lib/server/repositories/festival-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';
const COMMUNITY_ID_A = '10000000-0000-4000-8000-000000000001';
const COMMUNITY_ID_B = '10000000-0000-4000-8000-000000000002';

const stewardProfileA: UserProfile = {
	id: '20000000-0000-4000-8000-000000000004',
	role: 'steward',
	communityId: COMMUNITY_ID_A,
	organisationId: null
};

const userProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

function createExistingFestival(communityId: string) {
	return {
		id: FESTIVAL_ID,
		communityId,
		name: 'Semai Community Arts Gathering (demo)',
		eventDate: '2027-05-22',
		season: null,
		description: 'A community-led arts gathering.',
		howItIsCelebrated: 'The community decides the shared programme.',
		imagePath: null as string | null
	};
}

function createValidFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

	formData.set('festivalId', FESTIVAL_ID);
	formData.set('name', 'Semai Community Arts Gathering (demo)');
	formData.set('description', 'A community-led arts gathering.');
	formData.set('howItIsCelebrated', 'The community decides the shared programme.');
	formData.set('eventDate', '2027-05-22');

	for (const [key, value] of Object.entries(overrides)) {
		formData.set(key, value);
	}

	return formData;
}

function createEvent({
	profile,
	formData = createValidFormData(),
	params = { id: FESTIVAL_ID }
}: {
	profile: UserProfile | null;
	formData?: FormData;
	params?: { id: string };
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		params,
		request: new Request(`http://localhost/steward/festivals/${params.id}/edit`, {
			method: 'POST',
			body: formData
		}),
		url: new URL(`http://localhost/steward/festivals/${params.id}/edit`),
		locals: {
			safeGetSession: vi
				.fn()
				.mockResolvedValue(
					profile
						? { session: { user: { id: profile.id } }, user: { id: profile.id } }
						: { session: null, user: null }
				),
			supabase: { marker: 'request-scoped-client' }
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Load tests                                                                 */
/* -------------------------------------------------------------------------- */

describe('Steward festival edit load', () => {
	it('loads the steward own-community festival for the edit form', async () => {
		vi.mocked(getFestivalForManagement).mockResolvedValue(createExistingFestival(COMMUNITY_ID_A));

		const result = await load(createEvent({ profile: stewardProfileA }) as never);

		expect(result.festival.id).toBe(FESTIVAL_ID);
		expect(result.festival.eventDate).toBe('2027-05-22');
	});

	it('rejects a steward loading another community festival', async () => {
		vi.mocked(getFestivalForManagement).mockResolvedValue(createExistingFestival(COMMUNITY_ID_B));

		await expect(load(createEvent({ profile: stewardProfileA }) as never)).rejects.toMatchObject({
			status: 403
		});
	});

	it('returns 404 for an unknown festival', async () => {
		vi.mocked(getFestivalForManagement).mockResolvedValue(null);

		await expect(load(createEvent({ profile: stewardProfileA }) as never)).rejects.toMatchObject({
			status: 404
		});
	});

	it('rejects a non-steward profile', async () => {
		await expect(load(createEvent({ profile: userProfile }) as never)).rejects.toMatchObject({
			status: 403
		});
	});
});

/* -------------------------------------------------------------------------- */
/* Action tests                                                               */
/* -------------------------------------------------------------------------- */

describe('Steward festival edit action', () => {
	it('saves the edit for the steward own-community festival and redirects', async () => {
		vi.mocked(getFestivalForManagement).mockResolvedValue(createExistingFestival(COMMUNITY_ID_A));
		vi.mocked(updateFestival).mockResolvedValue(undefined);

		await expect(
			actions.edit(createEvent({ profile: stewardProfileA }) as never)
		).rejects.toMatchObject({
			status: 303,
			location: '/steward/festivals?saved=1'
		});

		expect(updateFestival).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			FESTIVAL_ID,
			stewardProfileA,
			expect.objectContaining({
				communityId: COMMUNITY_ID_A,
				name: 'Semai Community Arts Gathering (demo)'
			})
		);
	});

	it('rejects an edit submission with both a date and a season', async () => {
		const formData = createValidFormData({ season: 'Around March–April' });

		const result = (await actions.edit(
			createEvent({ profile: stewardProfileA, formData }) as never
		)) as { status: number; data: { errors: { field: string }[] } };

		expect(result.status).toBe(400);
		expect(result.data.errors[0]?.field).toBe('eventDate');
		expect(updateFestival).not.toHaveBeenCalled();
	});

	it('rejects a non-steward profile attempting to save an edit', async () => {
		const result = (await actions.edit(
			createEvent({ profile: userProfile }) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(updateFestival).not.toHaveBeenCalled();
	});

	it('rejects an edit when the repository refuses the scope', async () => {
		vi.mocked(getFestivalForManagement).mockResolvedValue(createExistingFestival(COMMUNITY_ID_B));
		vi.mocked(updateFestival).mockRejectedValue(
			new FestivalRepositoryError('You cannot manage festivals for this community.')
		);

		const result = (await actions.edit(
			createEvent({ profile: stewardProfileA }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(403);
		expect(result.data.message).toBe('You cannot manage festivals for this community.');
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(actions.edit(createEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303,
			location: `/auth/sign-in?redirectTo=%2Fsteward%2Ffestivals%2F${FESTIVAL_ID}%2Fedit`
		});

		expect(updateFestival).not.toHaveBeenCalled();
	});

	it('rejects a submission without a festival ID', async () => {
		const formData = new FormData();
		formData.set('name', 'Semai Community Arts Gathering (demo)');

		const result = (await actions.edit(
			createEvent({ profile: stewardProfileA, formData }) as never
		)) as { status: number };

		expect(result.status).toBe(400);
	});
});

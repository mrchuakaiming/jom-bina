/**
 * Tests for the steward festival create action.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import { actions } from '../../../src/routes/steward/festivals/new/+page.server';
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
		createFestival: vi.fn()
	};
});

import { createFestival } from '#lib/server/repositories/festival-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

const stewardProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000004',
	role: 'steward',
	communityId: COMMUNITY_ID,
	organisationId: null
};

const userProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

function createValidFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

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
	formData = createValidFormData()
}: {
	profile: UserProfile | null;
	formData?: FormData;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		request: new Request('http://localhost/steward/festivals/new', {
			method: 'POST',
			body: formData
		}),
		url: new URL('http://localhost/steward/festivals/new'),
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
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Steward festival create action', () => {
	it('creates the festival for the steward profile community and redirects', async () => {
		vi.mocked(createFestival).mockResolvedValue('30000000-0000-4000-8000-000000000009');

		await expect(actions.create(createEvent({ profile: stewardProfile }) as never)).rejects.toMatchObject({
			status: 303,
			location: '/steward/festivals?created=1'
		});

		// The community scope is derived from the trusted profile, not the form.
		expect(createFestival).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			expect.objectContaining({ communityId: COMMUNITY_ID, eventDate: '2027-05-22', season: null })
		);
	});

	it('rejects a submission with both a date and a season', async () => {
		const formData = createValidFormData({ season: 'Around March–April' });

		const result = (await actions.create(
			createEvent({ profile: stewardProfile, formData }) as never
		)) as { status: number; data: { errors: { field: string; message: string }[] } };

		expect(result.status).toBe(400);
		expect(result.data.errors[0]?.field).toBe('eventDate');
		expect(createFestival).not.toHaveBeenCalled();
	});

	it('rejects a submission with neither a date nor a season', async () => {
		const formData = createValidFormData({ eventDate: '' });

		const result = (await actions.create(
			createEvent({ profile: stewardProfile, formData }) as never
		)) as { status: number; data: { errors: { field: string; message: string }[] } };

		expect(result.status).toBe(400);
		expect(result.data.errors[0]?.field).toBe('season');
		expect(createFestival).not.toHaveBeenCalled();
	});

	it('rejects a non-steward profile attempting to create a festival', async () => {
		const result = (await actions.create(
			createEvent({ profile: userProfile }) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(createFestival).not.toHaveBeenCalled();
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(
			actions.create(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?redirectTo=%2Fsteward%2Ffestivals%2Fnew'
		});

		expect(createFestival).not.toHaveBeenCalled();
	});

	it('ignores a forged community ID in the submitted form data', async () => {
		vi.mocked(createFestival).mockResolvedValue('30000000-0000-4000-8000-000000000009');

		// A browser-supplied community ID is never used as the record scope.
		const formData = createValidFormData({ communityId: '10000000-0000-4000-8000-000000000002' });

		await expect(
			actions.create(createEvent({ profile: stewardProfile, formData }) as never)
		).rejects.toMatchObject({ status: 303 });

		expect(createFestival).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ communityId: COMMUNITY_ID })
		);
	});
});

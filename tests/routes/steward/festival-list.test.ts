/**
 * Tests for the steward festival management list server load.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import { actions, load } from '../../../src/routes/steward/festivals/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

vi.mock('#lib/server/repositories/festival-repository', () => ({
	deleteFestival: vi.fn(),
	getStewardFestivals: vi.fn(),
	FestivalRepositoryError: class FestivalRepositoryError extends Error {}
}));

import {
	deleteFestival,
	getStewardFestivals,
	FestivalRepositoryError
} from '#lib/server/repositories/festival-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const stewardProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000004',
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000002',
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
	search = '',
	formData = new FormData()
}: {
	profile: UserProfile | null;
	search?: string;
	formData?: FormData;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		url: new URL(`http://localhost/steward/festivals${search}`),
		request: new Request('http://localhost/steward/festivals', {
			method: 'POST',
			body: formData
		}),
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

function createDeleteFormData(festivalId: string): FormData {
	const formData = new FormData();
	formData.set('festivalId', festivalId);
	return formData;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('GET /steward/festivals load', () => {
	it('loads the steward own-community festivals with display labels', async () => {
		vi.mocked(getStewardFestivals).mockResolvedValue([
			{
				id: '30000000-0000-4000-8000-000000000002',
				communityId: '10000000-0000-4000-8000-000000000002',
				name: 'Semai Community Arts Gathering (demo)',
				eventDate: '2027-05-22',
				season: null,
				description: 'A community-led arts gathering.',
				howItIsCelebrated: 'The community decides the shared programme.',
				imagePath: null
			},
			{
				id: '30000000-0000-4000-8000-000000000001',
				communityId: '10000000-0000-4000-8000-000000000002',
				name: 'Hari Moyang (sample listing)',
				eventDate: null,
				season: 'Around March–April; confirm the annual date with organisers',
				description: 'A spiritually significant season.',
				howItIsCelebrated: 'The format is determined by the community.',
				imagePath: 'community/gathering.jpg'
			}
		]);

		const result = await load(createEvent({ profile: stewardProfile }) as never);

		expect(getStewardFestivals).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			stewardProfile
		);
		expect(result.festivals).toEqual([
			{
				id: '30000000-0000-4000-8000-000000000002',
				name: 'Semai Community Arts Gathering (demo)',
				dateOrSeasonLabel: '22 May 2027',
				hasImage: false
			},
			{
				id: '30000000-0000-4000-8000-000000000001',
				name: 'Hari Moyang (sample listing)',
				dateOrSeasonLabel: 'Around March–April; confirm the annual date with organisers',
				hasImage: true
			}
		]);
	});

	it('exposes the created confirmation flag from the redirect query', async () => {
		vi.mocked(getStewardFestivals).mockResolvedValue([]);

		const result = await load(
			createEvent({ profile: stewardProfile, search: '?created=1' }) as never
		);

		expect(result.isJustCreated).toBe(true);
		expect(result.isJustSaved).toBe(false);
	});

	it('exposes the saved confirmation flag from the redirect query', async () => {
		vi.mocked(getStewardFestivals).mockResolvedValue([]);

		const result = await load(
			createEvent({ profile: stewardProfile, search: '?saved=1' }) as never
		);

		expect(result.isJustSaved).toBe(true);
	});

	it('rejects a non-steward profile', async () => {
		await expect(load(createEvent({ profile: userProfile }) as never)).rejects.toMatchObject({
			status: 403
		});

		expect(getStewardFestivals).not.toHaveBeenCalled();
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(load(createEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?redirectTo=%2Fsteward%2Ffestivals'
		});
	});

	it('throws a 500 error when the festivals cannot be loaded', async () => {
		vi.mocked(getStewardFestivals).mockRejectedValue(
			new FestivalRepositoryError('Unable to load this community’s festivals.')
		);

		await expect(load(createEvent({ profile: stewardProfile }) as never)).rejects.toMatchObject({
			status: 500
		});
	});
});

describe('POST /steward/festivals delete action', () => {
	const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';

	it('deletes the own-community festival and redirects with the confirmation flag', async () => {
		vi.mocked(deleteFestival).mockResolvedValue(undefined);

		await expect(
			actions.delete(
				createEvent({
					profile: stewardProfile,
					formData: createDeleteFormData(FESTIVAL_ID)
				}) as never
			)
		).rejects.toMatchObject({ status: 303, location: '/steward/festivals?deleted=1' });

		expect(deleteFestival).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			FESTIVAL_ID,
			stewardProfile
		);
	});

	it('rejects a malformed festival ID without deleting', async () => {
		const result = (await actions.delete(
			createEvent({ profile: stewardProfile, formData: createDeleteFormData('not-a-uuid') }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(400);
		expect(deleteFestival).not.toHaveBeenCalled();
	});

	it('rejects a cross-community deletion with 403 and deletes nothing', async () => {
		vi.mocked(deleteFestival).mockRejectedValue(
			new FestivalRepositoryError('You cannot manage festivals for this community.')
		);

		const result = (await actions.delete(
			createEvent({ profile: stewardProfile, formData: createDeleteFormData(FESTIVAL_ID) }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(403);
		expect(result.data.message).toBe('You cannot manage festivals for this community.');
	});

	it('returns a friendly failure when the delete is rejected', async () => {
		vi.mocked(deleteFestival).mockRejectedValue(
			new FestivalRepositoryError('Unable to delete this festival. Please try again.')
		);

		const result = (await actions.delete(
			createEvent({ profile: stewardProfile, formData: createDeleteFormData(FESTIVAL_ID) }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(400);
		expect(result.data.message).toBe('Unable to delete this festival. Please try again.');
	});

	it('redirects an unauthenticated deletion attempt and deletes nothing', async () => {
		await expect(
			actions.delete(
				createEvent({
					profile: null,
					formData: createDeleteFormData(FESTIVAL_ID)
				}) as never
			)
		).rejects.toMatchObject({ status: 303 });

		expect(deleteFestival).not.toHaveBeenCalled();
	});
});

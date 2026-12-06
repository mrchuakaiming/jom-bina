/**
 * Tests for the steward festival management list server load.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import { load } from '../../../src/routes/steward/festivals/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

vi.mock('#lib/server/repositories/festival-repository', () => ({
	getStewardFestivals: vi.fn(),
	FestivalRepositoryError: class FestivalRepositoryError extends Error {}
}));

import { getStewardFestivals, FestivalRepositoryError } from '#lib/server/repositories/festival-repository';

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
	search = ''
}: {
	profile: UserProfile | null;
	search?: string;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		url: new URL(`http://localhost/steward/festivals${search}`),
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

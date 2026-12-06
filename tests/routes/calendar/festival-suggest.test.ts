/**
 * Tests for the new-festival suggestion page and submit action.
 */
import { describe, expect, it, vi } from 'vitest';

import { actions, load } from '../../../src/routes/calendar/suggest/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

vi.mock('#lib/server/repositories/festival-suggestion-repository', () => ({
	createNewFestivalSuggestion: vi.fn(),
	FestivalSuggestionRepositoryError: class FestivalSuggestionRepositoryError extends Error {},
	getSuggestionCommunities: vi.fn(),
	requireSuggestionCommunity: vi.fn()
}));

import {
	createNewFestivalSuggestion,
	FestivalSuggestionRepositoryError,
	getSuggestionCommunities,
	requireSuggestionCommunity
} from '#lib/server/repositories/festival-suggestion-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

const userProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

const stewardProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000004',
	role: 'steward',
	communityId: COMMUNITY_ID,
	organisationId: null
};

function createValidFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

	formData.set('communityId', COMMUNITY_ID);
	formData.set('name', 'River Blessing');
	formData.set('description', 'A blessing ceremony at the river.');
	formData.set('howItIsCelebrated', 'Offerings are prepared by families.');
	formData.set('eventDate', '2027-06-12');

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
		request: new Request('http://localhost/calendar/suggest', {
			method: 'POST',
			body: formData
		}),
		url: new URL('http://localhost/calendar/suggest'),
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

describe('GET /calendar/suggest load', () => {
	it('loads communities for an ordinary user', async () => {
		vi.mocked(getSuggestionCommunities).mockResolvedValue([
			{ id: COMMUNITY_ID, name: 'Semai' }
		]);

		const result = await load(createEvent({ profile: userProfile }) as never);

		expect(result.communities).toEqual([{ id: COMMUNITY_ID, name: 'Semai' }]);
	});

	it('rejects a steward account that should manage festivals directly', async () => {
		await expect(
			load(createEvent({ profile: stewardProfile }) as never)
		).rejects.toMatchObject({ status: 403 });
	});

	it('redirects an unauthenticated visitor to sign-in', async () => {
		await expect(
			load(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303 });
	});

	it('returns 500 when the community list cannot be loaded', async () => {
		vi.mocked(getSuggestionCommunities).mockRejectedValue(
			new FestivalSuggestionRepositoryError('Unable to load communities.')
		);

		await expect(
			load(createEvent({ profile: userProfile }) as never)
		).rejects.toMatchObject({ status: 500 });
	});
});

describe('new-festival suggestion action', () => {
	it('stores a valid suggestion as pending owned by the submitter', async () => {
		vi.mocked(requireSuggestionCommunity).mockResolvedValue(undefined);
		vi.mocked(createNewFestivalSuggestion).mockResolvedValue(undefined);

		const result = await actions.new(createEvent({ profile: userProfile }) as never);

		expect(result).toEqual({
			suggestionSuccess:
				'Thank you. Your suggestion has been submitted for the community steward to review.'
		});
		expect(createNewFestivalSuggestion).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			userProfile.id,
			expect.objectContaining({
				communityId: COMMUNITY_ID,
				name: 'River Blessing',
				eventDate: '2027-06-12',
				season: null
			})
		);
	});

	it('rejects an invalid submission without storing a suggestion', async () => {
		const formData = createValidFormData({ eventDate: '', season: '' });

		const result = (await actions.new(
			createEvent({ profile: userProfile, formData }) as never
		)) as { status: number; data: { errors: { field: string }[] } };

		expect(result.status).toBe(400);
		expect(result.data.errors[0]?.field).toBe('season');
		expect(createNewFestivalSuggestion).not.toHaveBeenCalled();
	});

	it('rejects a non-user role attempting the ordinary-user suggestion action', async () => {
		const result = (await actions.new(
			createEvent({ profile: stewardProfile }) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(createNewFestivalSuggestion).not.toHaveBeenCalled();
	});

	it('rejects an unknown proposed community', async () => {
		vi.mocked(requireSuggestionCommunity).mockRejectedValue(
			new FestivalSuggestionRepositoryError('Choose an existing community.')
		);

		const result = (await actions.new(
			createEvent({ profile: userProfile }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(400);
		expect(result.data.message).toBe('Choose an existing community.');
		expect(createNewFestivalSuggestion).not.toHaveBeenCalled();
	});

	it('returns a friendly failure when the insert is rejected', async () => {
		vi.mocked(requireSuggestionCommunity).mockResolvedValue(undefined);
		vi.mocked(createNewFestivalSuggestion).mockRejectedValue(
			new FestivalSuggestionRepositoryError('We could not submit your suggestion.')
		);

		const result = (await actions.new(
			createEvent({ profile: userProfile }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(400);
		expect(result.data.message).toBe('We could not submit your suggestion.');
	});

	it('redirects an unauthenticated submission attempt and stores nothing', async () => {
		await expect(
			actions.new(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303 });

		expect(createNewFestivalSuggestion).not.toHaveBeenCalled();
	});
});

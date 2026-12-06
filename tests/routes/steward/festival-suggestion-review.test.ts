/**
 * Tests for the steward festival suggestion review queue server load and action.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import {
	actions,
	load
} from '../../../src/routes/steward/festivals/suggestions/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

vi.mock('#lib/server/repositories/festival-suggestion-repository', () => ({
	getPendingFestivalSuggestions: vi.fn(),
	reviewFestivalSuggestion: vi.fn(),
	FestivalSuggestionRepositoryError: class FestivalSuggestionRepositoryError extends Error {}
}));

import {
	FestivalSuggestionRepositoryError,
	getPendingFestivalSuggestions,
	reviewFestivalSuggestion
} from '#lib/server/repositories/festival-suggestion-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';
const SUGGESTION_ID = '40000000-0000-4000-8000-000000000001';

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

function createLoadEvent({
	profile,
	search = ''
}: {
	profile: UserProfile | null;
	search?: string;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		url: new URL(`http://localhost/steward/festivals/suggestions${search}`),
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

function createReviewFormData(
	overrides: Record<string, string> = {}
): FormData {
	const formData = new FormData();

	formData.set('suggestionId', SUGGESTION_ID);
	formData.set('decision', 'approve');

	for (const [key, value] of Object.entries(overrides)) {
		formData.set(key, value);
	}

	return formData;
}

function createActionEvent({
	profile,
	formData = createReviewFormData()
}: {
	profile: UserProfile | null;
	formData?: FormData;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		request: new Request('http://localhost/steward/festivals/suggestions', {
			method: 'POST',
			body: formData
		}),
		url: new URL('http://localhost/steward/festivals/suggestions'),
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
/* Tests: load                                                                */
/* -------------------------------------------------------------------------- */

describe('GET /steward/festivals/suggestions load', () => {
	it('loads the own-community pending suggestions for the review queue', async () => {
		vi.mocked(getPendingFestivalSuggestions).mockResolvedValue([
			{
				id: SUGGESTION_ID,
				suggestionType: 'new_festival',
				submitterEmail: null,
				communityName: 'Semai',
				targetFestivalId: null,
				targetFestivalName: null,
				proposedName: 'River Blessing',
				proposedDescription: 'A blessing ceremony at the river.',
				proposedHowItIsCelebrated: 'Offerings are prepared by families.',
				proposedEventDate: '2027-06-12',
				proposedSeason: null,
				note: null,
				dateOrSeasonLabel: '12 June 2027'
			}
		]);

		const result = await load(createLoadEvent({ profile: stewardProfile }) as never);

		expect(getPendingFestivalSuggestions).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			stewardProfile
		);
		expect(result.suggestions).toHaveLength(1);
		expect(result.suggestions[0]?.proposedName).toBe('River Blessing');
		expect(result.isJustReviewed).toBe(false);
	});

	it('exposes the reviewed confirmation flag from the redirect query', async () => {
		vi.mocked(getPendingFestivalSuggestions).mockResolvedValue([]);

		const result = await load(
			createLoadEvent({ profile: stewardProfile, search: '?reviewed=1' }) as never
		);

		expect(result.isJustReviewed).toBe(true);
	});

	it('rejects a non-steward profile', async () => {
		await expect(load(createLoadEvent({ profile: userProfile }) as never)).rejects.toMatchObject({
			status: 403
		});

		expect(getPendingFestivalSuggestions).not.toHaveBeenCalled();
	});

	it('rejects a steward without a linked community', async () => {
		const scopelessSteward: UserProfile = {
			...stewardProfile,
			communityId: null
		};

		await expect(
			load(createLoadEvent({ profile: scopelessSteward }) as never)
		).rejects.toMatchObject({ status: 403 });

		expect(getPendingFestivalSuggestions).not.toHaveBeenCalled();
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(load(createLoadEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?redirectTo=%2Fsteward%2Ffestivals%2Fsuggestions'
		});
	});

	it('throws a 500 error when the suggestions cannot be loaded', async () => {
		vi.mocked(getPendingFestivalSuggestions).mockRejectedValue(
			new FestivalSuggestionRepositoryError('Unable to load the pending festival suggestions.')
		);

		await expect(
			load(createLoadEvent({ profile: stewardProfile }) as never)
		).rejects.toMatchObject({ status: 500 });
	});
});

/* -------------------------------------------------------------------------- */
/* Tests: review action                                                       */
/* -------------------------------------------------------------------------- */

describe('review action', () => {
	it('applies an approve decision for the linked community steward and redirects', async () => {
		vi.mocked(reviewFestivalSuggestion).mockResolvedValue(undefined);

		await expect(
			actions.review(createActionEvent({ profile: stewardProfile }) as never)
		).rejects.toMatchObject({
			status: 303,
			location: '/steward/festivals/suggestions?reviewed=1'
		});

		expect(reviewFestivalSuggestion).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			stewardProfile,
			{ suggestionId: SUGGESTION_ID, decision: 'approve' }
		);
	});

	it('applies a reject decision for the linked community steward', async () => {
		vi.mocked(reviewFestivalSuggestion).mockResolvedValue(undefined);

		const formData = createReviewFormData({ decision: 'reject' });

		await expect(
			actions.review(createActionEvent({ profile: stewardProfile, formData }) as never)
		).rejects.toMatchObject({ status: 303 });

		expect(reviewFestivalSuggestion).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			stewardProfile,
			{ suggestionId: SUGGESTION_ID, decision: 'reject' }
		);
	});

	it('rejects a malformed suggestion ID before calling the review function', async () => {
		const formData = createReviewFormData({ suggestionId: 'not-a-uuid' });

		const result = (await actions.review(
			createActionEvent({ profile: stewardProfile, formData }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(400);
		expect(reviewFestivalSuggestion).not.toHaveBeenCalled();
	});

	it('rejects an unknown decision before calling the review function', async () => {
		const formData = createReviewFormData({ decision: 'delete' });

		const result = (await actions.review(
			createActionEvent({ profile: stewardProfile, formData }) as never
		)) as { status: number };

		expect(result.status).toBe(400);
		expect(reviewFestivalSuggestion).not.toHaveBeenCalled();
	});

	it('rejects a non-steward profile attempting to review', async () => {
		const result = (await actions.review(
			createActionEvent({ profile: userProfile }) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(reviewFestivalSuggestion).not.toHaveBeenCalled();
	});

	it('reports a failed review without redirecting', async () => {
		vi.mocked(reviewFestivalSuggestion).mockRejectedValue(
			new FestivalSuggestionRepositoryError('This festival suggestion has already been reviewed.')
		);

		const result = (await actions.review(
			createActionEvent({ profile: stewardProfile }) as never
		)) as { status: number; data: { message: string } };

		// A failed review surfaces the repository's safe message and stays on
		// the queue page instead of redirecting.
		expect(result.status).toBe(400);
		expect(result.data.message).toBe('This festival suggestion has already been reviewed.');
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(
			actions.review(createActionEvent({ profile: null }) as never)
		).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?redirectTo=%2Fsteward%2Ffestivals%2Fsuggestions'
		});

		expect(reviewFestivalSuggestion).not.toHaveBeenCalled();
	});
});

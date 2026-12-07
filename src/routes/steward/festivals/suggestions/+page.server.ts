/**
 * Steward festival suggestion review queue server load and review actions.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	FestivalSuggestionRepositoryError,
	getPendingFestivalSuggestions,
	reviewFestivalSuggestion
} from '#lib/server/repositories/festival-suggestion-repository.js';
import {
	FestivalSuggestionReviewValidationError,
	validateFestivalSuggestionReview
} from '#lib/domain/festival-suggestion-review-validation.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the pending festival suggestions for the steward's own community.
 *
 * The scope comes from the trusted profile, never from route or form input.
 * The RLS policy `festival_suggestions_steward_read` hides every other
 * community's pending suggestions, and non-stewards see nothing at all.
 *
 * @param event - SvelteKit server load event.
 * @returns The pending suggestions for the review queue.
 * @throws Redirect for unauthenticated requests and HttpError 403/500 otherwise.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can review festival suggestions.');
	}

	let suggestions;

	try {
		suggestions = await getPendingFestivalSuggestions(event.locals.supabase, profile);
	} catch (loadError) {
		if (loadError instanceof FestivalSuggestionRepositoryError) {
			throw error(
				500,
				'We could not load the pending suggestions right now. Please try again shortly.'
			);
		}

		throw loadError;
	}

	return {
		isJustReviewed: event.url.searchParams.get('reviewed') === '1',
		suggestions
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Records a steward's approve or reject decision on one pending suggestion.
 *
 * The decision and any resulting festival creation or update are applied
 * atomically by the database function `public.review_festival_suggestion`,
 * which re-checks the steward's community scope and refuses to review a
 * suggestion twice. Only the pending queue is ever acted on here.
 */
export const actions: Actions = {
	review: async (event) => {
		const { profile } = await requireSession(event);

		if (!isSteward(profile) || profile.communityId === null) {
			return fail(403, {
				message: 'Only a community steward can review festival suggestions.'
			});
		}

		const formData = await event.request.formData();

		let input;
		try {
			input = validateFestivalSuggestionReview({
				suggestionId: formData.get('suggestionId'),
				decision: formData.get('decision')
			});
		} catch (validationError) {
			if (validationError instanceof FestivalSuggestionReviewValidationError) {
				return fail(400, { message: validationError.message });
			}

			throw validationError;
		}

		try {
			await reviewFestivalSuggestion(event.locals.supabase, profile, input);
		} catch (reviewError) {
			if (reviewError instanceof FestivalSuggestionRepositoryError) {
				return fail(400, { message: reviewError.message });
			}

			throw reviewError;
		}

		throw redirect(303, '/steward/festivals/suggestions?reviewed=1');
	}
};

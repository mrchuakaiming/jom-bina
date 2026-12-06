/**
 * New-festival suggestion server load and submit action.
 */
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	FestivalSuggestionValidationError,
	validateNewFestivalSuggestion
} from '#lib/domain/festival-suggestion-validation.js';
import {
	createNewFestivalSuggestion,
	FestivalSuggestionRepositoryError,
	getSuggestionCommunities,
	requireSuggestionCommunity
} from '#lib/server/repositories/festival-suggestion-repository.js';
import { requireSession } from '#lib/server/protected-action.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the community options for the new-festival suggestion form.
 *
 * Suggestions are an ordinary-user workflow; stewards, NGO, and admin
 * accounts manage festivals directly instead, so only `user` accounts are
 * offered the form.
 *
 * @param event - SvelteKit server load event.
 * @returns Community options for the form.
 * @throws Redirect for unauthenticated requests and HttpError 403/500 otherwise.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'user') {
		throw error(403, 'Only an ordinary account can suggest festivals here.');
	}

	try {
		const communities = await getSuggestionCommunities(event.locals.supabase);

		return { communities };
	} catch (loadError) {
		if (loadError instanceof FestivalSuggestionRepositoryError) {
			throw error(500, 'We could not load communities right now. Please try again shortly.');
		}

		throw loadError;
	}
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Stores a validated new-festival suggestion with pending status.
 *
 * The submission never writes to the published `festivals` table; the RLS
 * policy `festival_suggestions_user_insert` also confines inserts to
 * authenticated `user` accounts that own the row they create.
 */
export const actions: Actions = {
	new: async (event) => {
		const { userId, profile } = await requireSession(event);

		// Only ordinary-user accounts may use the suggestion workflow.
		if (profile.role !== 'user') {
			return fail(403, {
				message: 'Only an ordinary account can suggest festivals.',
				errors: []
			});
		}

		const formData = await event.request.formData();

		let input;
		try {
			input = validateNewFestivalSuggestion(formData);
		} catch (validationError) {
			if (validationError instanceof FestivalSuggestionValidationError) {
				return fail(400, {
					message: undefined,
					errors: [{ field: validationError.field, message: validationError.message }],
					values: readFormValues(formData)
				});
			}

			throw validationError;
		}

		// The proposed community must exist before a suggestion is stored.
		try {
			await requireSuggestionCommunity(event.locals.supabase, input.communityId);
		} catch (communityError) {
			if (communityError instanceof FestivalSuggestionRepositoryError) {
				return fail(400, {
					message: communityError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw communityError;
		}

		try {
			await createNewFestivalSuggestion(event.locals.supabase, userId, input);
		} catch (insertError) {
			if (insertError instanceof FestivalSuggestionRepositoryError) {
				return fail(400, {
					message: insertError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw insertError;
		}

		// The suggestion stays pending; the published calendar is unchanged.
		return {
			suggestionSuccess:
				'Thank you. Your suggestion has been submitted for the community steward to review.'
		};
	}
};

function readFormValues(formData: FormData) {
	return {
		communityId: String(formData.get('communityId') ?? ''),
		name: String(formData.get('name') ?? ''),
		description: String(formData.get('description') ?? ''),
		howItIsCelebrated: String(formData.get('howItIsCelebrated') ?? ''),
		eventDate: String(formData.get('eventDate') ?? ''),
		season: String(formData.get('season') ?? ''),
		note: String(formData.get('note') ?? '')
	};
}

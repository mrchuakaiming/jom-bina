/**
 * Festival detail server load for signed-in users, with the edit-suggestion action.
 */
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	FestivalRepositoryError,
	getFestivalById
} from '#lib/server/repositories/festival-repository.js';
import {
	createFestivalEditSuggestion,
	FestivalSuggestionRepositoryError,
	getFestivalForSuggestion
} from '#lib/server/repositories/festival-suggestion-repository.js';
import {
	FestivalSuggestionValidationError,
	validateFestivalEditSuggestion
} from '#lib/domain/festival-suggestion-validation.js';
import { requireSession } from '#lib/server/protected-action.js';

/**
 * Loads one festival for its detail page.
 *
 * An unknown festival ID returns a 404 not-found response; a record whose
 * date-or-season pair is somehow invalid (blocked by the database
 * constraint) still renders with a safe fallback label.
 *
 * @param event - SvelteKit server load event with the route festival ID.
 * @returns The festival detail data for the page.
 * @throws HttpError 404 when the festival does not exist.
 * @throws HttpError 500 when the festival cannot be loaded.
 */
export const load: PageServerLoad = async ({ locals, params }) => {
	let festival;

	try {
		festival = await getFestivalById(locals.supabase, params.id);
	} catch (loadError) {
		if (loadError instanceof FestivalRepositoryError) {
			throw error(500, 'We could not load this festival right now. Please try again shortly.');
		}

		throw loadError;
	}

	if (!festival) {
		throw error(404, 'This festival does not exist.');
	}

	return { festival };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Stores an edit suggestion for the displayed festival with pending status.
 *
 * The suggestion is scoped to the festival's own community, and only text
 * fields may be proposed: community assignment and images are never
 * suggested. The published `festivals` row is unchanged until the linked
 * steward approves the suggestion (task 4.7). The action is named `edit` to
 * match the `actionName` the shared SuggestionForm posts to.
 */
export const actions: Actions = {
	edit: async (event) => {
		const { userId, profile } = await requireSession(event);

		// Only ordinary-user accounts may use the suggestion workflow.
		if (profile.role !== 'user') {
			return fail(403, {
				message: 'Only an ordinary account can suggest festival edits.',
				errors: []
			});
		}

		const formData = await event.request.formData();
		const festivalId = formData.get('festivalId');

		if (typeof festivalId !== 'string') {
			return fail(400, {
				message: 'This festival suggestion request is invalid.',
				errors: []
			});
		}

		let target;
		try {
			target = await getFestivalForSuggestion(event.locals.supabase, festivalId);
		} catch (targetError) {
			if (targetError instanceof FestivalSuggestionRepositoryError) {
				return fail(400, {
					message: targetError.message,
					errors: []
				});
			}

			throw targetError;
		}

		if (!target) {
			return fail(404, {
				message: 'This festival does not exist.',
				errors: []
			});
		}

		let input;
		try {
			// The stored values detect unchanged proposals, so a no-op edit can
			// never become a reviewable suggestion.
			input = validateFestivalEditSuggestion(formData, target.fields);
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

		try {
			await createFestivalEditSuggestion(
				event.locals.supabase,
				userId,
				target.communityId,
				input
			);
		} catch (insertError) {
			if (insertError instanceof FestivalSuggestionRepositoryError) {
				return fail(400, {
					message: insertError.message,
					errors: []
				});
			}

			throw insertError;
		}

		// The suggestion stays pending; the published festival is unchanged.
		return {
			suggestionSuccess:
				'Thank you. Your suggested edit has been submitted for the community steward to review.'
		};
	}
};

function readFormValues(formData: FormData) {
	return {
		festivalId: String(formData.get('festivalId') ?? ''),
		name: String(formData.get('name') ?? ''),
		description: String(formData.get('description') ?? ''),
		howItIsCelebrated: String(formData.get('howItIsCelebrated') ?? ''),
		eventDate: String(formData.get('eventDate') ?? ''),
		season: String(formData.get('season') ?? ''),
		note: String(formData.get('note') ?? '')
	};
}

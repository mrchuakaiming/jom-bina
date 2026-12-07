/**
 * Steward edit-festival server load and edit action.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { FestivalValidationError, validateFestivalInput } from '#lib/domain/festival-validation.js';
import {
	FestivalRepositoryError,
	getFestivalForManagement,
	requireFestivalManagementScope,
	updateFestival
} from '#lib/server/repositories/festival-repository.js';
import { FestivalImageValidationError, uploadFestivalImage } from '#lib/server/festival-image.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the steward's own festival for the edit page.
 *
 * A festival belonging to another community is rejected here so no editable
 * management page is ever exposed, even when requested directly by URL.
 *
 * @param event - SvelteKit server load event with the route festival ID.
 * @returns The festival values for the edit form.
 * @throws Redirect for unauthenticated requests, HttpError 403 for non-stewards
 * or cross-community festivals, HttpError 404 for unknown festivals, and
 * HttpError 500 on query failure.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can edit festivals.');
	}

	let festival;

	try {
		festival = await getFestivalForManagement(event.locals.supabase, event.params.id);
	} catch (loadError) {
		if (loadError instanceof FestivalRepositoryError) {
			throw error(404, 'This festival does not exist.');
		}

		throw loadError;
	}

	if (!festival) {
		throw error(404, 'This festival does not exist.');
	}

	try {
		requireFestivalManagementScope(profile, festival.communityId);
	} catch {
		throw error(403, 'You cannot edit festivals for another community.');
	}

	return {
		festival: {
			id: festival.id,
			name: festival.name,
			description: festival.description,
			howItIsCelebrated: festival.howItIsCelebrated,
			eventDate: festival.eventDate,
			season: festival.season,
			imagePath: festival.imagePath
		}
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Saves an edit to the steward's own community festival.
 */
export const actions: Actions = {
	edit: async (event) => {
		const { profile } = await requireSession(event);

		if (!isSteward(profile) || profile.communityId === null) {
			return fail(403, { message: 'Only a community steward can edit festivals.', errors: [] });
		}

		const formData = await event.request.formData();
		const festivalIdValue = formData.get('festivalId');

		if (typeof festivalIdValue !== 'string') {
			return fail(400, { message: 'This festival request is invalid.', errors: [] });
		}

		let input;
		try {
			// The community scope is attached from the trusted profile, so a
			// client-supplied community ID can never retarget the edit.
			input = validateFestivalInput(formData, profile.communityId);
		} catch (validationError) {
			if (validationError instanceof FestivalValidationError) {
				return fail(400, {
					message: undefined,
					errors: [{ field: validationError.field, message: validationError.message }],
					values: readFormValues(formData)
				});
			}

			throw validationError;
		}

		// A newly uploaded file replaces the stored image; a checked remove
		// control clears it; otherwise the hidden imagePath field keeps the
		// current image unchanged.
		const uploadedFile = formData.get('image');
		const isImageRemoved = formData.get('removeImage') === 'on';
		let imagePath = input.imagePath;

		if (uploadedFile instanceof File && uploadedFile.size > 0) {
			if (isImageRemoved) {
				return fail(400, {
					message: 'Choose either a replacement image or remove the image, not both.',
					errors: [],
					values: readFormValues(formData)
				});
			}

			try {
				imagePath = await uploadFestivalImage(
					event.locals.supabase,
					uploadedFile,
					profile.communityId
				);
			} catch (uploadError) {
				if (
					uploadError instanceof FestivalImageValidationError ||
					uploadError instanceof Error
				) {
					return fail(400, {
						message: uploadError.message,
						errors: [],
						values: readFormValues(formData)
					});
				}

				throw uploadError;
			}
		} else if (isImageRemoved) {
			imagePath = null;
		}

		try {
			await updateFestival(event.locals.supabase, festivalIdValue, profile, {
				...input,
				imagePath
			});
		} catch (updateError) {
			if (updateError instanceof FestivalRepositoryError) {
				const status = updateError.message.includes('cannot manage') ? 403 : 400;

				return fail(status, {
					message: updateError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw updateError;
		}

		// Steward edits publish immediately; redirect back to the management
		// list where the confirmation is shown.
		throw redirect(303, '/steward/festivals?saved=1');
	}
};

function readFormValues(formData: FormData) {
	return {
		name: String(formData.get('name') ?? ''),
		description: String(formData.get('description') ?? ''),
		howItIsCelebrated: String(formData.get('howItIsCelebrated') ?? ''),
		eventDate: String(formData.get('eventDate') ?? ''),
		season: String(formData.get('season') ?? '')
	};
}

/**
 * Steward new-festival server load and create action.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { FestivalValidationError, validateFestivalInput } from '#lib/domain/festival-validation.js';
import {
	createFestival,
	FestivalRepositoryError
} from '#lib/server/repositories/festival-repository.js';
import { FestivalImageValidationError, uploadFestivalImage } from '#lib/server/festival-image.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Guards the new-festival page for stewards with a linked community.
 *
 * @param event - SvelteKit server load event.
 * @returns Empty page data; the gate is the purpose of this load.
 * @throws Redirect for unauthenticated requests and HttpError 403 for
 * non-steward profiles.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can add festivals.');
	}

	return {};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Creates a published festival for the steward's linked community.
 */
export const actions: Actions = {
	create: async (event) => {
		const { profile } = await requireSession(event);

		if (!isSteward(profile) || profile.communityId === null) {
			return fail(403, { message: 'Only a community steward can add festivals.', errors: [] });
		}

		const formData = await event.request.formData();

		let input;
		try {
			// The community scope is attached from the trusted profile, so a
			// client-supplied community ID can never place the festival in
			// another community.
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

		// The community-scoped Storage policies are the upload boundary; the
		// helper only adds the file type and size checks.
		let imagePath: string | null;
		try {
			imagePath = await uploadFestivalImage(
				event.locals.supabase,
				formData.get('image'),
				profile.communityId
			);
		} catch (uploadError) {
			if (uploadError instanceof FestivalImageValidationError) {
				return fail(400, {
					message: uploadError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			if (uploadError instanceof Error) {
				return fail(400, {
					message: uploadError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw uploadError;
		}

		try {
			await createFestival(event.locals.supabase, { ...input, imagePath });
		} catch (createError) {
			if (createError instanceof FestivalRepositoryError) {
				return fail(400, {
					message: createError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw createError;
		}

		// Steward changes publish immediately; the calendar shows the new
		// festival on the next visit.
		throw redirect(303, '/steward/festivals?created=1');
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

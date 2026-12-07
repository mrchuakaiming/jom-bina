/**
 * Steward festival management server load.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	deleteFestival,
	FestivalRepositoryError,
	getStewardFestivals
} from '#lib/server/repositories/festival-repository.js';
import { isFestivalUuid } from '#lib/domain/festival-validation.js';
import { formatFestivalDateLabel } from '#lib/domain/festival-date.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the signed-in steward's own community festivals for management.
 *
 * The scope comes from the trusted profile, never from route or form input;
 * a non-steward or scopeless profile is shown an error.
 *
 * @param event - SvelteKit server load event.
 * @returns The steward's festivals with a display label for each entry.
 * @throws Redirect for unauthenticated requests and HttpError 403/500 otherwise.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can manage festivals.');
	}

	let festivals;

	try {
		festivals = await getStewardFestivals(event.locals.supabase, profile);
	} catch (loadError) {
		if (loadError instanceof FestivalRepositoryError) {
			throw error(500, 'We could not load your festivals right now. Please try again shortly.');
		}

		throw loadError;
	}

	return {
		// The query flag is set by the create redirect; the success note is
		// shown once after the steward returns to the management list.
		isJustCreated: event.url.searchParams.get('created') === '1',
		isJustSaved: event.url.searchParams.get('saved') === '1',
		isJustDeleted: event.url.searchParams.get('deleted') === '1',
		festivals: festivals.map((festival) => ({
			id: festival.id,
			name: festival.name,
			dateOrSeasonLabel: formatFestivalDateLabel({
				eventDate: festival.eventDate,
				season: festival.season
			}),
			hasImage: festival.imagePath !== null && festival.imagePath.length > 0
		}))
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Deletes one of the steward's own community festivals.
 *
 * The community scope is verified against the trusted profile inside the
 * repository, so a cross-community or non-steward submission is rejected and
 * nothing is removed.
 */
export const actions: Actions = {
	delete: async (event) => {
		const { profile } = await requireSession(event);
		const formData = await event.request.formData();
		const festivalIdValue = formData.get('festivalId');

		if (typeof festivalIdValue !== 'string' || !isFestivalUuid(festivalIdValue)) {
			return fail(400, { message: 'This festival request is invalid.' });
		}

		try {
			await deleteFestival(event.locals.supabase, festivalIdValue, profile);
		} catch (deleteError) {
			if (deleteError instanceof FestivalRepositoryError) {
				return fail(deleteError.message.includes('cannot manage') ? 403 : 400, {
					message: deleteError.message
				});
			}

			throw deleteError;
		}

		// The deletion publishes immediately; redirect back to the management
		// list where the confirmation is shown.
		throw redirect(303, '/steward/festivals?deleted=1');
	}
};

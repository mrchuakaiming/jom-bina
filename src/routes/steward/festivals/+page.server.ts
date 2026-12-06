/**
 * Steward festival management server load.
 */
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import {
	FestivalRepositoryError,
	getStewardFestivals
} from '#lib/server/repositories/festival-repository.js';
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

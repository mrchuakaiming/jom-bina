/**
 * Festival detail server load for signed-in users.
 */
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import {
	FestivalRepositoryError,
	getFestivalById
} from '#lib/server/repositories/festival-repository.js';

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

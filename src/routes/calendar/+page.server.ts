import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import { FestivalRepositoryError, getFestivalCalendarData } from '#lib/server/repositories/festival-repository.js';

/**
 * Loads festival entries and community options for the signed-in calendar page.
 *
 * @param event - SvelteKit server load event with the request-scoped Supabase client.
 * @returns Festival records and community filter options.
 * @throws HttpError 500 when the calendar data cannot be loaded.
 */
export const load: PageServerLoad = async ({ locals }) => {
	try {
		return await getFestivalCalendarData(locals.supabase);
	} catch (loadError) {
		if (loadError instanceof FestivalRepositoryError) {
			throw error(500, 'We could not load the festival calendar. Please try again shortly.');
		}

		throw loadError;
	}
};
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import { FestivalRepositoryError, getFestivalCalendarData } from '#lib/server/repositories/festival-repository.js';

/** Matches the view model's `YYYY-MM` month key. */
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Loads festival entries and community options for the signed-in calendar page.
 *
 * The selected month, community filter, and view are echoed from the URL so a
 * shared or reloaded calendar link restores the same position; the client
 * keeps the URL updated as the visitor navigates.
 *
 * @param event - SvelteKit server load event with the request-scoped Supabase client.
 * @returns Festival records, community filter options, and the URL state.
 * @throws HttpError 500 when the calendar data cannot be loaded.
 */
export const load: PageServerLoad = async ({ locals, url }) => {
	try {
		const calendarData = await getFestivalCalendarData(locals.supabase);

		const monthParam = url.searchParams.get('month') ?? '';
		const communityParam = url.searchParams.get('community') ?? '';
		const viewParam = url.searchParams.get('view') ?? '';

		return {
			...calendarData,
			// The view model validates the month again; an invalid or missing
			// value falls back to the current month there.
			month: MONTH_PATTERN.test(monthParam) ? monthParam : undefined,
			communityId: communityParam || undefined,
			view: viewParam === 'list' ? 'list' : viewParam === 'grid' ? 'grid' : undefined
		};
	} catch (loadError) {
		if (loadError instanceof FestivalRepositoryError) {
			throw error(500, 'We could not load the festival calendar. Please try again shortly.');
		}

		throw loadError;
	}
};
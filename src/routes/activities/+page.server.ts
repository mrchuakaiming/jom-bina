/**
 * Server load for the donation drives listing page.
 */
import type { PageServerLoad } from './$types';

import { listDonationDrives } from '#lib/server/activities.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the donation drives visible to the current request.
 *
 * Row Level Security decides visibility: approved drives for regular users,
 * plus the organisation's own pending and rejected drives for NGO accounts.
 *
 * @param event - SvelteKit server load event.
 * @returns Donation drive list data including an empty and error state flag.
 */
export const load: PageServerLoad = async ({ locals }) => {
	const drives = await listDonationDrives(locals.supabase);

	return {
		drives,
		hasError: false
	};
};

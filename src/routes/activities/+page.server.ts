/**
 * Server load for the donation drives listing page.
 */
import type { PageServerLoad } from './$types';

import { listDonationDrives, listDonationDrivesByStatus } from '#lib/server/activities.js';
import { isNgo } from '#lib/domain/permissions.js';
import { requireSession } from '#lib/server/protected-action.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the published (approved) donation drives for everyone, plus the
 * signed-in NGO's own pending and rejected submissions as a separate
 * management section.
 *
 * The published list is approved-only for every role; NGO submissions reach
 * the NGO through the dedicated section below, never blended into the public
 * listing. RLS additionally scopes those management rows to the caller's own
 * organisation.
 *
 * @param event - SvelteKit server load event.
 * @returns Donation drive list data including management submissions.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	const drives = await listDonationDrives(event.locals.supabase);

	const ownSubmissions = isNgo(profile)
		? await listDonationDrivesByStatus(event.locals.supabase)
		: [];

	return {
		drives,
		ownSubmissions,
		hasError: false
	};
};

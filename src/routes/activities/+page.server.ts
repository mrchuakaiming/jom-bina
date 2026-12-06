/**
 * Server load for the donation drives listing page.
 */
import type { PageServerLoad } from './$types';

import {
	getParticipationCounts,
	listDonationDrives,
	listDonationDrivesByStatus
} from '#lib/server/activities.js';
import { isAdmin, isNgo } from '#lib/domain/permissions.js';
import { requireSession } from '#lib/server/protected-action.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the published (approved) donation drives for everyone, plus the
 * signed-in NGO's own pending and rejected submissions as a separate
 * management section with aggregate participation counts.
 *
 * The published list is approved-only for every role; NGO submissions reach
 * the NGO through the dedicated section below, never blended into the public
 * listing. RLS additionally scopes those management rows to the caller's own
 * organisation, and the counts come from a SECURITY DEFINER function that
 * exposes aggregates only — never participant identities.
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

	// Only admins (published list) and NGOs (own submissions) see counts; the
	// database function also denies counts outside the caller's own scope.
	const countedDrives = isAdmin(profile)
		? drives
		: isNgo(profile)
			? ownSubmissions
			: [];
	const participationCounts =
		countedDrives.length > 0
			? await getParticipationCounts(
					event.locals.supabase,
					countedDrives.map((drive) => drive.id)
				)
			: new Map<string, number>();

	return {
		drives,
		ownSubmissions,
		participationCounts: Object.fromEntries(participationCounts),
		hasError: false
	};
};

/**
 * Server load and admin actions for the donation drives listing page.
 */
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	deleteDonationDrive,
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

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Deletes a donation drive directly from the dashboard.
	 *
	 * Admin-only through both the trusted profile check and the
	 * `activities_admin_delete` RLS policy. The database cascade on
	 * `activity_joins.activity_id` removes participation rows with the drive.
	 */
	delete: async (event) => {
		const { profile } = await requireSession(event);

		if (!isAdmin(profile)) {
			return fail(403, { deleteError: 'Only administrators can delete donation drives.' });
		}

		const driveId = event.url.searchParams.get('id');

		if (!driveId) {
			return fail(400, { deleteError: 'Missing donation drive identifier.' });
		}

		const deleteError = await deleteDonationDrive(event.locals.supabase, profile, driveId);

		if (deleteError) {
			return fail(500, { deleteError });
		}

		return { deleteSuccess: 'Donation drive deleted.' };
	}
};

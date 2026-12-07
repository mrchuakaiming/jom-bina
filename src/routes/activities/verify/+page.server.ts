/**
 * Server load and actions for the admin donation drive verification page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { isAdmin } from '#lib/domain/permissions.js';
import { deleteDonationDrive, listDonationDrivesByStatus } from '#lib/server/activities.js';
import { requireSession } from '#lib/server/protected-action.js';

/**
 * Lists pending and rejected donation drives for admin review.
 *
 * Non-admin accounts are redirected; the RLS policies also hide pending
 * drives from everyone except the owning NGO and admins, so this page is
 * doubly protected. Rejected drives stay listed here so admins can see the
 * outcome of past decisions.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isAdmin(profile)) {
		throw redirect(303, '/activities');
	}

	const [pendingDrives, rejectedDrives] = await Promise.all([
		listDonationDrivesByStatus(event.locals.supabase, 'pending'),
		listDonationDrivesByStatus(event.locals.supabase, 'rejected')
	]);

	return {
		pendingDrives,
		rejectedDrives,
		hasError: false
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Approves a pending donation drive so it becomes publicly visible.
	 */
	approve: async (event) => {
		const { profile } = await requireSession(event);

		if (!isAdmin(profile)) {
			return fail(403, { error: 'Only administrators can verify donation drives.' });
		}

		const driveId = event.url.searchParams.get('id');

		if (!driveId) {
			return fail(400, { error: 'Missing donation drive identifier.' });
		}

		const { error } = await event.locals.supabase
			.from('activities')
			.update({
				status: 'approved',
				reviewed_by: profile.id,
				reviewed_at: new Date().toISOString()
			})
			.eq('id', driveId)
			.eq('status', 'pending');

		if (error) {
			return fail(500, { error: 'We could not approve the donation drive. Please try again.' });
		}

		return { actionSuccess: 'Donation drive approved and published.' };
	},

	/**
	 * Rejects a pending donation drive so it stays out of the public listing.
	 */
	reject: async (event) => {
		const { profile } = await requireSession(event);

		if (!isAdmin(profile)) {
			return fail(403, { error: 'Only administrators can verify donation drives.' });
		}

		const driveId = event.url.searchParams.get('id');

		if (!driveId) {
			return fail(400, { error: 'Missing donation drive identifier.' });
		}

		const { error } = await event.locals.supabase
			.from('activities')
			.update({
				status: 'rejected',
				reviewed_by: profile.id,
				reviewed_at: new Date().toISOString()
			})
			.eq('id', driveId)
			.eq('status', 'pending');

		if (error) {
			return fail(500, { error: 'We could not reject the donation drive. Please try again.' });
		}

		return { actionSuccess: 'Donation drive rejected and kept unpublished.' };
	},

	/**
	 * Deletes a donation drive and its participation records.
	 *
	 * Admin-only through both the trusted profile check and the
	 * `activities_admin_delete` RLS policy. The database cascade on
	 * `activity_joins.activity_id` removes participation rows with the drive.
	 */
	delete: async (event) => {
		const { profile } = await requireSession(event);

		if (!isAdmin(profile)) {
			return fail(403, { error: 'Only administrators can delete donation drives.' });
		}

		const driveId = event.url.searchParams.get('id');

		if (!driveId) {
			return fail(400, { error: 'Missing donation drive identifier.' });
		}

		const deleteError = await deleteDonationDrive(event.locals.supabase, profile, driveId);

		if (deleteError) {
			return fail(500, { error: deleteError });
		}

		return { actionSuccess: 'Donation drive deleted.' };
	}
};

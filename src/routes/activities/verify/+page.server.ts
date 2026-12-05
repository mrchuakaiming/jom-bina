/**
 * Server load and actions for the admin donation drive verification page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { isAdmin } from '#lib/domain/permissions.js';
import { requireSession } from '#lib/server/protected-action.js';

/** Row shape for the pending-drive query. */
type PendingDriveRow = {
	id: string;
	title: string;
	organizer: string;
	summary: string;
	goal: string;
	impact_explanation: string;
	joining_instructions: string;
	event_date: string | null;
	location: string | null;
	organisations: { name: string }[] | null;
	communities: { name: string }[] | null;
};

const PENDING_DRIVE_COLUMNS = `
	id, title, organizer, summary, goal, impact_explanation,
	joining_instructions, event_date, location,
	organisations ( name ),
	communities ( name )
`;

/**
 * Lists all pending donation drives for admin review.
 *
 * Non-admin accounts are redirected; the RLS policies also hide pending
 * drives from everyone except the owning NGO and admins, so this page is
 * doubly protected.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isAdmin(profile)) {
		throw redirect(303, '/activities');
	}

	const { data, error } = await event.locals.supabase
		.from('activities')
		.select(PENDING_DRIVE_COLUMNS)
		.eq('status', 'pending')
		.order('id', { ascending: true });

	if (error) {
		return { pendingDrives: [], hasError: true };
	}

	const pendingDrives = (data ?? []).map((row) => {
		const pendingRow = row as PendingDriveRow;

		return {
			id: pendingRow.id,
			title: pendingRow.title,
			organizer: pendingRow.organizer,
			summary: pendingRow.summary,
			goal: pendingRow.goal,
			impactExplanation: pendingRow.impact_explanation,
			joiningInstructions: pendingRow.joining_instructions,
			eventDate: pendingRow.event_date,
			location: pendingRow.location,
			organisationName: pendingRow.organisations?.[0]?.name ?? null,
			communityName: pendingRow.communities?.[0]?.name ?? null
		};
	});

	return { pendingDrives, hasError: false };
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
	}
};

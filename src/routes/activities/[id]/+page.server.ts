/**
 * Server load and actions for the donation drive detail page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	getDonationDrive,
	hasUserJoined,
	joinDonationDrive,
	withdrawFromDonationDrive
} from '#lib/server/activities.js';
import { requireSession } from '#lib/server/protected-action.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads one donation drive and the signed-in user's participation state.
 *
 * An unknown or invisible drive ID (including unpublished drives for regular
 * users, hidden by RLS) shows the not-found state.
 *
 * @param event - SvelteKit server load event.
 * @returns The drive, participation state, and a safe return path.
 */
export const load: PageServerLoad = async ({ locals, params }) => {
	const drive = await getDonationDrive(locals.supabase, params.id);

	if (!drive) {
		throw redirect(404, '/activities');
	}

	const { session, user } = await locals.safeGetSession();
	const hasJoined =
		session && user ? await hasUserJoined(locals.supabase, drive.id, user.id) : false;

	return {
		drive,
		hasJoined
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Records the signed-in user's participation in this donation drive.
	 *
	 * Uses the protected-action gate: unauthenticated requests never create a
	 * record and are sent to sign-in with this page as the return destination.
	 */
	join: async (event) => {
		const { userId } = await requireSession(event);
		const drive = await getDonationDrive(event.locals.supabase, event.params.id);

		// RLS hides unpublished drives from regular users; treat as unjoinable.
		if (!drive || drive.status !== 'approved') {
			return fail(404, { joinError: 'This donation drive is not open for participation.' });
		}

		const joinError = await joinDonationDrive(event.locals.supabase, drive.id, userId);

		if (joinError) {
			return fail(500, { joinError });
		}

		return { joinSuccess: true };
	},

	/**
	 * Removes the signed-in user's own participation in this donation drive.
	 */
	withdraw: async (event) => {
		const { userId } = await requireSession(event);

		const withdrawError = await withdrawFromDonationDrive(
			event.locals.supabase,
			event.params.id,
			userId
		);

		if (withdrawError) {
			return fail(500, { withdrawError });
		}

		return { withdrawSuccess: true };
	}
};

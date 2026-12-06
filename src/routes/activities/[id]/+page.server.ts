/**
 * Server load and actions for the donation drive detail page.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import {
	getDonationDrive,
	hasUserJoined,
	joinDonationDrive,
	withdrawFromDonationDrive
} from '#lib/server/activities.js';
import { canManageOrganisation } from '#lib/domain/permissions.js';
import { requireSession } from '#lib/server/protected-action.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads one donation drive and the signed-in user's participation state.
 *
 * Visibility follows the verification rules: regular users only reach
 * approved drives; the owning NGO and admins also reach pending and rejected
 * drives, matching their management views. An unknown or forbidden drive ID
 * shows the not-found state.
 *
 * @param event - SvelteKit server load event.
 * @returns The drive, participation state, and management permissions.
 */
export const load: PageServerLoad = async (event) => {
	const { userId, profile } = await requireSession(event);

	const drive = await getDonationDrive(event.locals.supabase, event.params.id);

	if (!drive) {
		throw error(404, 'Donation drive not found.');
	}

	// The published view is approved-only; pending and rejected drives stay
	// reachable for the owning NGO and admins, matching their management
	// views. RLS already hides other organisations' drives; this explicit
	// check keeps the intended rule if a policy is ever relaxed.
	const canManage =
		profile.role === 'admin' || canManageOrganisation(profile, drive.organisationId ?? '');

	if (drive.status !== 'approved' && !canManage) {
		throw error(404, 'Donation drive not found.');
	}

	const hasJoined = await hasUserJoined(event.locals.supabase, drive.id, userId);

	return {
		drive,
		hasJoined,
		canManage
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

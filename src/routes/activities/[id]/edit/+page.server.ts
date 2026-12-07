/**
 * Server load and actions for editing an organisation's own donation drive.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { getDonationDrive } from '#lib/server/activities.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isDonationDriveManager, validateDonationDriveForm } from '#lib/server/drive-validation.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the community list and one of the NGO's own drives for editing.
 *
 * Drives belonging to other organisations are invisible through RLS, so a
 * cross-organisation edit attempt reaches the same not-found redirect.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isDonationDriveManager(profile)) {
		throw redirect(303, '/activities');
	}

	const drive = await getDonationDrive(event.locals.supabase, event.params.id);

	if (!drive) {
		throw error(404, 'Donation drive not found.');
	}

	const { data: communities } = await event.locals.supabase
		.from('communities')
		.select('id, name')
		.order('name', { ascending: true });

	return { drive, communities: communities ?? [] };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Saves edits to the organisation's own donation drive.
	 *
	 * The edit is stored as pending so an admin re-verifies changed content
	 * before it becomes public again.
	 */
	update: async (event) => {
		const { profile } = await requireSession(event);

		if (!isDonationDriveManager(profile)) {
			return fail(403, { error: 'Only NGO accounts can edit donation drives.' });
		}

		const existingDrive = await getDonationDrive(event.locals.supabase, event.params.id);

		// RLS already hides other organisations' drives; re-check explicitly so
		// a manipulated request can never publish to another organisation.
		if (!existingDrive) {
			return fail(404, { error: 'That donation drive was not found for your organisation.' });
		}

		const formData = await event.request.formData();
		const { input, errors } = validateDonationDriveForm(formData);

		if (!input) {
			return fail(400, { errors, values: Object.fromEntries(formData) });
		}

		// Keep the drive scoped to the NGO's own organisation regardless of any
		// client-supplied organisation or community identifiers.
		const { error } = await event.locals.supabase
			.from('activities')
			.update({
				community_id: input.communityId,
				title: input.title,
				summary: input.summary,
				goal: input.goal,
				impact_explanation: input.impactExplanation,
				joining_instructions: input.joiningInstructions,
				event_date: input.eventDate,
				location: input.location,
				organisation_id: profile.organisationId,
				status: 'pending',
				reviewed_by: null,
				reviewed_at: null
			})
			.eq('id', event.params.id);

		if (error) {
			return fail(500, { error: 'We could not save the donation drive. Please try again.' });
		}

		throw redirect(303, '/activities');
	}
};

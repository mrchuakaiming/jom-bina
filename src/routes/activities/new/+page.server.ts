/**
 * Server load and actions for the NGO donation drive creation page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { requireSession } from '#lib/server/protected-action.js';
import { isDonationDriveManager, validateDonationDriveForm } from '#lib/server/drive-validation.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the community list for the drive form and guards the page for NGOs.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isDonationDriveManager(profile)) {
		throw redirect(303, '/activities');
	}

	const { data: communities, error } = await event.locals.supabase
		.from('communities')
		.select('id, name')
		.order('name', { ascending: true });

	if (error) {
		return { communities: [], organisationId: profile.organisationId };
	}

	return { communities, organisationId: profile.organisationId };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Creates a pending donation drive for the signed-in NGO's organisation.
	 *
	 * The organisation ID always comes from the authenticated profile; any
	 * client-supplied organisation value is ignored.
	 */
	create: async (event) => {
		const { profile } = await requireSession(event);

		if (!isDonationDriveManager(profile)) {
			return fail(403, { error: 'Only NGO accounts can create donation drives.' });
		}

		const formData = await event.request.formData();
		const { input, errors } = validateDonationDriveForm(formData);

		if (!input) {
			return fail(400, { errors, values: Object.fromEntries(formData) });
		}

		// The organiser label comes from the NGO's own organisation record, so a
		// client cannot brand a drive as a different organisation.
		const { data: organisation, error: organisationError } = await event.locals.supabase
			.from('organisations')
			.select('name')
			.eq('id', profile.organisationId)
			.maybeSingle();

		if (organisationError || !organisation) {
			return fail(500, { error: 'We could not confirm your organisation. Please try again.' });
		}

		const { error } = await event.locals.supabase
			.from('activities')
			.insert({
				community_id: input.communityId,
				title: input.title,
				organizer: organisation.name,
				summary: input.summary,
				goal: input.goal,
				impact_explanation: input.impactExplanation,
				joining_instructions: input.joiningInstructions,
				event_date: input.eventDate,
				location: input.location,
				organisation_id: profile.organisationId,
				created_by: profile.id,
				status: 'pending'
			});

		if (error) {
			return fail(500, { error: 'We could not save the donation drive. Please try again.' });
		}

		throw redirect(303, '/activities');
	}
};

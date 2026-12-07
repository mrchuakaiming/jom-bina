/**
 * Server load and actions for the steward application page.
 */
import { error, fail } from '@sveltejs/kit';

import {
	loadMyStewardApplications,
	submitStewardApplication,
} from '#lib/server/steward-applications.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads communities and the signed-in user's applications; user accounts only.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'user') {
		throw error(403, 'Only user accounts can apply to be a steward.');
	}

	const [applications, communitiesData] = await Promise.all([
		loadMyStewardApplications(event.locals.supabase, profile.id),
		event.locals.supabase
			.from('communities')
			.select('id, name')
			.order('name', { ascending: true }),
	]);

	if (communitiesData.error || !communitiesData.data) {
		throw error(500, 'We could not load the communities right now. Please try again.');
	}

	return {
		applications,
		communities: communitiesData.data,
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async (event) => {
		const { profile } = await requireSession(event);

		if (profile.role !== 'user') {
			return fail(403, { ok: false, message: 'Only user accounts can apply to be a steward.' });
		}

		const formData = await event.request.formData();
		const communityId = String(formData.get('communityId') ?? '').trim();
		const statement = String(formData.get('statement') ?? '').trim();
		const applicantName = String(formData.get('applicantName') ?? '').trim();

		if (!communityId || !applicantName) {
			return fail(400, { ok: false, message: 'Please choose a community and enter your name.' });
		}

		const result = await submitStewardApplication(
			event.locals.supabase,
			profile,
			communityId,
			statement,
			applicantName,
		);

		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

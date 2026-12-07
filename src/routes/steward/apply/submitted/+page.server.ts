/**
 * Server load for the submitted steward applications page.
 */
import { error } from '@sveltejs/kit';

import { loadMyStewardApplications } from '#lib/server/steward-applications.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Shows the signed-in user's steward applications; user accounts only.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'user') {
		throw error(403, 'Only user accounts can apply to be a steward.');
	}

	let applications;
	try {
		applications = await loadMyStewardApplications(event.locals.supabase, profile.id);
	} catch {
		throw error(500, 'We could not load your applications right now. Please try again.');
	}

	return { applications };
};

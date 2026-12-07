/**
 * Server load for steward submitted missions.
 */
import { error } from '@sveltejs/kit';

import { loadStewardMissions } from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Allows only steward accounts to view their submitted missions and review feedback.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'steward') {
		throw error(403, 'Only steward accounts can access this page.');
	}

	let missions;
	try {
		missions = await loadStewardMissions(event.locals.supabase, profile);
	} catch {
		throw error(500, 'We could not load your submitted missions right now. Please try again.');
	}

	return { missions };
};

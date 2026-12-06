/**
 * Server load for the steward dashboard.
 */
import { error } from '@sveltejs/kit';

import { requireSession } from '#lib/server/protected-action.js';
import type { PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Allows only steward accounts to access the steward dashboard.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'steward') {
		throw error(403, 'Only steward accounts can access this page.');
	}

	return {
		communityId: profile.communityId,
	};
};

/**
 * Server load for the admin dashboard.
 */
import { error } from '@sveltejs/kit';

import { requireSession } from '#lib/server/protected-action.js';
import type { PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Allows only admin accounts to access the admin dashboard.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'admin') {
		throw error(403, 'Only admin accounts can access this page.');
	}

	return {};
};

/**
 * Root server layout load that exposes the current authenticated session.
 */
import type { LayoutServerLoad } from './$types';

import { ensureUserProfile } from '#lib/server/user-profile.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the validated session and bootstraps the user profile on first login.
 *
 * @param event - SvelteKit server load event.
 * @returns Session, user, and trusted profile data for the layout.
 */
export const load: LayoutServerLoad = async ({ locals }) => {
	const { session, user } = await locals.safeGetSession();

	if (!session || !user) {
		return {
			session,
			user,
			profile: null
		};
	}

	const profile = await ensureUserProfile(locals.supabase, user.id);

	return {
		session,
		user,
		profile
	};
};

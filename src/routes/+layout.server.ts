/**
 * Root server layout load that exposes the current authenticated session.
 */
import type { LayoutServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the validated session for the current request.
 *
 * @param event - SvelteKit server load event.
 * @returns Session data for the layout.
 */
export const load: LayoutServerLoad = async ({ locals }) => {
	const { session, user } = await locals.safeGetSession();

	return {
		session,
		user
	};
};

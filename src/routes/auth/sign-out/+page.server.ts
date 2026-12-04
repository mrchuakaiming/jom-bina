/**
 * Server actions for signing out.
 */
import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Redirects direct visits to the sign-out route.
 */
export const load: PageServerLoad = async () => {
	throw redirect(303, '/');
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Signs the current user out and returns to the home page.
	 */
	default: async ({ locals }) => {
		await locals.supabase.auth.signOut();
		throw redirect(303, '/');
	}
};

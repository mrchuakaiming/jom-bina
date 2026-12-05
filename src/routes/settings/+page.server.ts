/**
 * Server load for the account settings page.
 */
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { ensureUserProfile } from '#lib/server/user-profile.js';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getAccountTypeLabel(role: string): string {
	if (role === 'admin') {
		return 'Admin';
	}
	if (role === 'ngo') {
		return 'NGO';
	}
	if (role === 'steward') {
		return 'Steward';
	}
	return 'Personal';
}

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the signed-in user's basic account details.
 */
export const load: PageServerLoad = async ({ locals }) => {
	const { session, user } = await locals.safeGetSession();

	if (!session || !user) {
		throw redirect(303, '/auth/sign-in');
	}

	const profile = await ensureUserProfile(locals.supabase, user.id);

	return {
		email: user.email ?? '',
		name:
			typeof user.user_metadata?.full_name === 'string' ? (user.user_metadata.full_name as string) : '',
		accountType: getAccountTypeLabel(profile?.role ?? 'user'),
	};
};

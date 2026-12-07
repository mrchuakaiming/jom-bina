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
 * Loads the signed-in user's basic account details, including the community
 * or organisation the account represents.
 */
export const load: PageServerLoad = async ({ locals }) => {
	const { session, user } = await locals.safeGetSession();

	if (!session || !user) {
		throw redirect(303, '/auth/sign-in');
	}

	const profile = await ensureUserProfile(locals.supabase, user.id);

	let communityName: string | null = null;
	let organisationName: string | null = null;

	if (profile?.role === 'steward' && profile.communityId) {
		const community = await locals.supabase
			.from('communities')
			.select('name')
			.eq('id', profile.communityId)
			.maybeSingle();
		communityName = (community.data as { name: string } | null)?.name ?? null;
	}

	if (profile?.role === 'ngo' && profile.organisationId) {
		const organisation = await locals.supabase
			.from('organisations')
			.select('name')
			.eq('id', profile.organisationId)
			.maybeSingle();
		organisationName = (organisation.data as { name: string } | null)?.name ?? null;
	}

	return {
		email: user.email ?? '',
		name:
			typeof user.user_metadata?.full_name === 'string' ? (user.user_metadata.full_name as string) : '',
		accountType: getAccountTypeLabel(profile?.role ?? 'user'),
		communityName,
		organisationName,
	};
};

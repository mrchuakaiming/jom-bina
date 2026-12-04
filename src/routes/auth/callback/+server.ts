/**
 * Auth callback endpoint that exchanges Supabase sign-in codes for a session.
 */
import { redirect } from '@sveltejs/kit';
import type { EmailOtpType } from '@supabase/supabase-js';
import type { RequestHandler } from './$types';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const DEFAULT_NEXT_PATH = '/';

function getSafeNextPath(nextValue: string | null): string {
	if (!nextValue || !nextValue.startsWith('/') || nextValue.startsWith('//')) {
		return DEFAULT_NEXT_PATH;
	}

	return nextValue;
}

function isEmailOtpType(value: string | null): value is EmailOtpType {
	return value === 'magiclink' || value === 'email' || value === 'recovery' || value === 'invite';
}

/* -------------------------------------------------------------------------- */
/* GET handler                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Completes magic-link sign-in and redirects to a safe next page.
 */
export const GET: RequestHandler = async ({ url, locals }) => {
	const code = url.searchParams.get('code');
	const tokenHash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type');
	const nextPath = getSafeNextPath(url.searchParams.get('next'));

	if (code) {
		const { error } = await locals.supabase.auth.exchangeCodeForSession(code);

		if (!error) {
			throw redirect(303, nextPath);
		}
	}

	if (tokenHash && isEmailOtpType(type)) {
		const { error } = await locals.supabase.auth.verifyOtp({
			type,
			token_hash: tokenHash
		});

		if (!error) {
			throw redirect(303, nextPath);
		}
	}

	throw redirect(303, '/auth/sign-in?error=invalid_link');
};

/**
 * Server actions for the sign-in page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getSafeRedirectPath(value: string | null): string {
	if (!value || !value.startsWith('/') || value.startsWith('//')) {
		return '/';
	}

	return value;
}

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Redirects signed-in users away from the sign-in page.
 *
 * @param event - SvelteKit server load event.
 * @returns Sign-in page data including callback errors.
 */
export const load: PageServerLoad = async ({ locals, url }) => {
	const { session } = await locals.safeGetSession();

	if (session) {
		throw redirect(303, getSafeRedirectPath(url.searchParams.get('redirectTo')));
	}

	const errorCode = url.searchParams.get('error');
	const error =
		errorCode === 'invalid_link'
			? 'This sign-in link is invalid or has expired. Please request a new link.'
			: null;

	return {
		error,
		redirectTo: getSafeRedirectPath(url.searchParams.get('redirectTo'))
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	/**
	 * Signs a user in with email and password.
	 */
	default: async ({ request, locals, url }) => {
		const formData = await request.formData();
		const emailValue = formData.get('email');
		const passwordValue = formData.get('password');
		const redirectToValue = formData.get('redirectTo');
		const email = typeof emailValue === 'string' ? emailValue.trim() : '';
		const password = typeof passwordValue === 'string' ? passwordValue : '';
		const redirectTo =
			typeof redirectToValue === 'string' ? getSafeRedirectPath(redirectToValue) : '/';

		if (email.length === 0 || password.length === 0) {
			return fail(400, {
				email,
				error: 'Enter your email address and password to sign in.',
				success: false
			});
		}

		const { error } = await locals.supabase.auth.signInWithPassword({
			email,
			password
		});

		if (error) {
			return fail(400, {
				email,
				error: 'The email address or password is incorrect. Please try again.',
				success: false
			});
		}

		throw redirect(303, redirectTo);
	}
};

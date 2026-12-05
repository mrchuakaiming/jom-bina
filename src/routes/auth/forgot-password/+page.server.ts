/**
 * Server actions for the forgot-password page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Redirects signed-in users away from forgot-password page.
 */
export const load: PageServerLoad = async ({ locals }) => {
	const { session } = await locals.safeGetSession();
	if (session) {
		throw redirect(303, '/');
	}

	return {};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		const formData = await request.formData();
		const emailValue = formData.get('email');
		const email = typeof emailValue === 'string' ? emailValue.trim() : '';

		if (email.length === 0) {
			return fail(400, {
				email,
				error: 'Enter your email address so we can send a password reset link.',
				success: false,
			});
		}

		const emailRedirectTo = `${url.origin}/auth/callback?next=/auth/reset-password`;
		const { error } = await locals.supabase.auth.resetPasswordForEmail(email, {
			redirectTo: emailRedirectTo,
		});

		if (error) {
			return fail(400, {
				email,
				error: 'We could not send the password reset link. Please try again.',
				success: false,
			});
		}

		return { email, error: null, success: true };
	},
};

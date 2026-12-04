/**
 * Server actions for the registration page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Redirects signed-in users away from the registration page.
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
	/**
	 * Registers a new user with name, email, and password.
	 */
	default: async ({ request, locals, url }) => {
		const formData = await request.formData();
		const nameValue = formData.get('name');
		const emailValue = formData.get('email');
		const passwordValue = formData.get('password');

		const name = typeof nameValue === 'string' ? nameValue.trim() : '';
		const email = typeof emailValue === 'string' ? emailValue.trim() : '';
		const password = typeof passwordValue === 'string' ? passwordValue : '';

		if (name.length === 0 || email.length === 0 || password.length === 0) {
			return fail(400, {
				name,
				email,
				error: 'Enter your name, email address, and password to register.',
				success: false
			});
		}

		if (password.length < 8) {
			return fail(400, {
				name,
				email,
				error: 'Password must be at least 8 characters long.',
				success: false
			});
		}

		const emailRedirectTo = `${url.origin}/auth/callback`;
		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: {
				data: {
					full_name: name
				},
				emailRedirectTo
			}
		});

		if (error) {
			return fail(400, {
				name,
				email,
				error: 'We could not create your account. Please check your details and try again.',
				success: false
			});
		}

		// If email confirmation is enabled, Supabase may return a user with no session.
		if (data.session) {
			throw redirect(303, '/');
		}

		return {
			name,
			email,
			error: null,
			success: true
		};
	}
};

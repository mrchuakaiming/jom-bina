/**
 * Server actions for the reset-password page.
 */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Requires a signed-in recovery session before allowing password reset.
 */
export const load: PageServerLoad = async ({ locals }) => {
	const { session } = await locals.safeGetSession();
	if (!session) {
		throw redirect(303, '/auth/sign-in');
	}

	return {};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const { session } = await locals.safeGetSession();
		if (!session) {
			throw redirect(303, '/auth/sign-in');
		}

		const formData = await request.formData();
		const passwordValue = formData.get('password');
		const confirmValue = formData.get('confirmPassword');
		const password = typeof passwordValue === 'string' ? passwordValue : '';
		const confirmPassword = typeof confirmValue === 'string' ? confirmValue : '';

		if (password.length < 8) {
			return fail(400, {
				error: 'Password must be at least 8 characters long.',
				success: false,
			});
		}

		if (password !== confirmPassword) {
			return fail(400, {
				error: 'Passwords do not match. Please try again.',
				success: false,
			});
		}

		const { error } = await locals.supabase.auth.updateUser({ password });
		if (error) {
			return fail(400, {
				error: 'We could not update your password. Please try again.',
				success: false,
			});
		}

		return { error: null, success: true };
	},
};

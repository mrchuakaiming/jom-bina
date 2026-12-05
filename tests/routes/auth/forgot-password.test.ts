/**
 * Tests for the forgot-password server load and action.
 */
import { describe, expect, it, vi } from 'vitest';

import { actions, load } from '../../../src/routes/auth/forgot-password/+page.server';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('load /auth/forgot-password', () => {
	it('redirects signed-in users to the home page', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: { id: 'user-1' },
		});

		const event = {
			locals: {
				safeGetSession,
			},
		};

		await expect(load(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/',
		});
	});

	it('returns an empty result when the user is not signed in', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({ session: null, user: null });

		const event = {
			locals: {
				safeGetSession,
			},
		};

		await expect(load(event as never)).resolves.toEqual({});
	});
});

describe('POST /auth/forgot-password', () => {
	it('returns an error when the email address is missing', async () => {
		const resetPasswordForEmail = vi.fn();
		const formData = new FormData();
		formData.set('email', '   ');

		const event = {
			request: new Request('http://localhost/auth/forgot-password', {
				method: 'POST',
				body: formData,
			}),
			url: new URL('http://localhost/auth/forgot-password'),
			locals: {
				supabase: {
					auth: {
						resetPasswordForEmail,
					},
				},
			},
		};

		const result = (await actions.default(event as never)) as {
			status: number;
			data: { error: string; email: string; success: boolean };
		};

		expect(resetPasswordForEmail).not.toHaveBeenCalled();
		expect(result.status).toBe(400);
		expect(result.data.error).toBe(
			'Enter your email address so we can send a password reset link.',
		);
		expect(result.data.success).toBe(false);
	});

	it('sends a reset email and returns success when Supabase accepts the request', async () => {
		const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
		const formData = new FormData();
		formData.set('email', 'person@example.com');

		const event = {
			request: new Request('http://localhost/auth/forgot-password', {
				method: 'POST',
				body: formData,
			}),
			url: new URL('http://localhost/auth/forgot-password'),
			locals: {
				supabase: {
					auth: {
						resetPasswordForEmail,
					},
				},
			},
		};

		const result = await actions.default(event as never);

		expect(resetPasswordForEmail).toHaveBeenCalledWith('person@example.com', {
			redirectTo: 'http://localhost/auth/callback?next=/auth/reset-password',
		});
		expect(result).toEqual({ email: 'person@example.com', error: null, success: true });
	});

	it('returns a clear error when Supabase cannot send the reset email', async () => {
		const resetPasswordForEmail = vi.fn().mockResolvedValue({
			error: { message: 'Email rate limit exceeded' },
		});
		const formData = new FormData();
		formData.set('email', 'person@example.com');

		const event = {
			request: new Request('http://localhost/auth/forgot-password', {
				method: 'POST',
				body: formData,
			}),
			url: new URL('http://localhost/auth/forgot-password'),
			locals: {
				supabase: {
					auth: {
						resetPasswordForEmail,
					},
				},
			},
		};

		const result = (await actions.default(event as never)) as {
			status: number;
			data: { error: string; email: string; success: boolean };
		};

		expect(result.status).toBe(400);
		expect(result.data.error).toBe('We could not send the password reset link. Please try again.');
		expect(result.data.success).toBe(false);
	});
});

/**
 * Tests for the reset-password server load and action.
 */
import { describe, expect, it, vi } from 'vitest';

import { actions, load } from '../../../src/routes/auth/reset-password/+page.server';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('load /auth/reset-password', () => {
	it('redirects to sign in when there is no active session', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({ session: null, user: null });

		const event = {
			locals: {
				safeGetSession,
			},
		};

		await expect(load(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in',
		});
	});

	it('allows the page to load when a signed-in session exists', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: { id: 'user-1' },
		});

		const event = {
			locals: {
				safeGetSession,
			},
		};

		await expect(load(event as never)).resolves.toEqual({});
	});
});

describe('POST /auth/reset-password', () => {
	it('redirects to sign in when the user is not signed in', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({ session: null, user: null });
		const updateUser = vi.fn();
		const formData = new FormData();
		formData.set('password', 'new-password');
		formData.set('confirmPassword', 'new-password');

		const event = {
			request: new Request('http://localhost/auth/reset-password', {
				method: 'POST',
				body: formData,
			}),
			locals: {
				safeGetSession,
				supabase: {
					auth: {
						updateUser,
					},
				},
			},
		};

		await expect(actions.default(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in',
		});
		expect(updateUser).not.toHaveBeenCalled();
	});

	it('returns an error when the new password is too short', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: { id: 'user-1' },
		});
		const updateUser = vi.fn();
		const formData = new FormData();
		formData.set('password', 'short');
		formData.set('confirmPassword', 'short');

		const event = {
			request: new Request('http://localhost/auth/reset-password', {
				method: 'POST',
				body: formData,
			}),
			locals: {
				safeGetSession,
				supabase: {
					auth: {
						updateUser,
					},
				},
			},
		};

		const result = (await actions.default(event as never)) as {
			status: number;
			data: { error: string; success: boolean };
		};

		expect(updateUser).not.toHaveBeenCalled();
		expect(result.status).toBe(400);
		expect(result.data.error).toBe('Password must be at least 8 characters long.');
	});

	it('returns an error when the password confirmation does not match', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: { id: 'user-1' },
		});
		const updateUser = vi.fn();
		const formData = new FormData();
		formData.set('password', 'new-password');
		formData.set('confirmPassword', 'different-password');

		const event = {
			request: new Request('http://localhost/auth/reset-password', {
				method: 'POST',
				body: formData,
			}),
			locals: {
				safeGetSession,
				supabase: {
					auth: {
						updateUser,
					},
				},
			},
		};

		const result = (await actions.default(event as never)) as {
			status: number;
			data: { error: string; success: boolean };
		};

		expect(updateUser).not.toHaveBeenCalled();
		expect(result.status).toBe(400);
		expect(result.data.error).toBe('Passwords do not match. Please try again.');
	});

	it('updates the password when the new password is valid', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: { id: 'user-1' },
		});
		const updateUser = vi.fn().mockResolvedValue({ error: null });
		const formData = new FormData();
		formData.set('password', 'new-password');
		formData.set('confirmPassword', 'new-password');

		const event = {
			request: new Request('http://localhost/auth/reset-password', {
				method: 'POST',
				body: formData,
			}),
			locals: {
				safeGetSession,
				supabase: {
					auth: {
						updateUser,
					},
				},
			},
		};

		const result = await actions.default(event as never);

		expect(updateUser).toHaveBeenCalledWith({ password: 'new-password' });
		expect(result).toEqual({ error: null, success: true });
	});

	it('returns a clear error when Supabase cannot update the password', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: { id: 'user-1' },
		});
		const updateUser = vi.fn().mockResolvedValue({ error: { message: 'Auth error' } });
		const formData = new FormData();
		formData.set('password', 'new-password');
		formData.set('confirmPassword', 'new-password');

		const event = {
			request: new Request('http://localhost/auth/reset-password', {
				method: 'POST',
				body: formData,
			}),
			locals: {
				safeGetSession,
				supabase: {
					auth: {
						updateUser,
					},
				},
			},
		};

		const result = (await actions.default(event as never)) as {
			status: number;
			data: { error: string; success: boolean };
		};

		expect(result.status).toBe(400);
		expect(result.data.error).toBe('We could not update your password. Please try again.');
		expect(result.data.success).toBe(false);
	});
});

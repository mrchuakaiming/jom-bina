/**
 * Tests for the auth callback route.
 */
import { describe, expect, it, vi } from 'vitest';

import { GET } from '../../../src/routes/auth/callback/+server';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('GET /auth/callback', () => {
	it('redirects to sign-in with an error when the sign-in link is expired or invalid', async () => {
		const exchangeCodeForSession = vi.fn().mockResolvedValue({
			error: { message: 'Invalid or expired code' }
		});

		const event = {
			url: new URL('http://localhost/auth/callback?code=expired-code'),
			locals: {
				supabase: {
					auth: {
						exchangeCodeForSession,
						verifyOtp: vi.fn()
					}
				}
			}
		};

		await expect(GET(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?error=invalid_link'
		});

		expect(exchangeCodeForSession).toHaveBeenCalledWith('expired-code');
	});

	it('redirects to the home page after a valid sign-in code is exchanged', async () => {
		const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });

		const event = {
			url: new URL('http://localhost/auth/callback?code=valid-code'),
			locals: {
				supabase: {
					auth: {
						exchangeCodeForSession,
						verifyOtp: vi.fn()
					}
				}
			}
		};

		await expect(GET(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/'
		});
	});
});

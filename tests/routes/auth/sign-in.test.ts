/**
 * Tests for the sign-in server action.
 */
import { describe, expect, it, vi } from 'vitest';

import { actions } from '../../../src/routes/auth/sign-in/+page.server';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('POST /auth/sign-in', () => {
	it('returns a clear error when the email or password is incorrect', async () => {
		const signInWithPassword = vi.fn().mockResolvedValue({
			data: { user: null, session: null },
			error: { message: 'Invalid login credentials' }
		});

		const formData = new FormData();
		formData.set('email', 'person@example.com');
		formData.set('password', 'wrong-password');

		const event = {
			request: new Request('http://localhost/auth/sign-in', {
				method: 'POST',
				body: formData
			}),
			locals: {
				supabase: {
					auth: {
						signInWithPassword
					}
				}
			}
		};

		const result = (await actions.default(event as never)) as {
			status: number;
			data: { error: string; email: string; success: boolean };
		};

		expect(signInWithPassword).toHaveBeenCalledWith({
			email: 'person@example.com',
			password: 'wrong-password'
		});
		expect(result.status).toBe(400);
		expect(result.data.error).toBe(
			'The email address or password is incorrect. Please try again.'
		);
		expect(result.data.email).toBe('person@example.com');
		expect(result.data.success).toBe(false);
	});
});

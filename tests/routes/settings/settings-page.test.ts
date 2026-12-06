/**
 * Tests for the settings page server load.
 */
import { describe, expect, it, vi } from 'vitest';

import { ensureUserProfile } from '../../../src/lib/server/user-profile.js';
import { load } from '../../../src/routes/settings/+page.server';

vi.mock('../../../src/lib/server/user-profile.js', () => ({
	ensureUserProfile: vi.fn(),
}));

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('load /settings', () => {
	it('redirects to sign in when the user is not signed in', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({ session: null, user: null });

		const event = {
			locals: {
				safeGetSession,
				supabase: {},
			},
		};

		await expect(load(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in',
		});
	});

	it('returns account details and maps the admin role to a clear account type', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-1' } },
			user: {
				id: 'user-1',
				email: 'admin@example.com',
				user_metadata: { full_name: 'Admin Person' },
			},
		});
		vi.mocked(ensureUserProfile).mockResolvedValue({
			userId: 'user-1',
			role: 'admin',
			communityId: null,
		});

		const event = {
			locals: {
				safeGetSession,
				supabase: {},
			},
		};

		const result = await load(event as never);

		expect(ensureUserProfile).toHaveBeenCalledWith({}, 'user-1');
		expect(result).toEqual({
			email: 'admin@example.com',
			name: 'Admin Person',
			accountType: 'Admin',
		});
	});

	it('shows Personal when there is no saved profile role', async () => {
		const safeGetSession = vi.fn().mockResolvedValue({
			session: { user: { id: 'user-2' } },
			user: {
				id: 'user-2',
				email: 'person@example.com',
				user_metadata: {},
			},
		});
		vi.mocked(ensureUserProfile).mockResolvedValue(null);

		const event = {
			locals: {
				safeGetSession,
				supabase: {},
			},
		};

		const result = await load(event as never);

		expect(result).toEqual({
			email: 'person@example.com',
			name: '',
			accountType: 'Personal',
		});
	});
});

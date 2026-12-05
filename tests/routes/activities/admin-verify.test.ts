/**
 * Tests for the admin donation drive verification actions.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { actions } from '../../../src/routes/activities/verify/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const DRIVE_ID = '50000000-0000-4000-8000-000000000009';
const ADMIN_ID = '20000000-0000-4000-8000-000000000006';

const adminProfile: UserProfile = {
	id: ADMIN_ID,
	role: 'admin',
	communityId: null,
	organisationId: null
};

const regularUserProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

function createVerificationEvent({
	profile,
	action,
	driveId = DRIVE_ID
}: {
	profile: UserProfile | null;
	action: 'approve' | 'reject';
	driveId?: string | null;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);
	const url = new URL(
		driveId ? `http://localhost/activities/verify?id=${driveId}` : 'http://localhost/activities/verify'
	);

	return {
		params: {},
		request: new Request(url, { method: 'POST' }),
		url,
		locals: {
			safeGetSession: vi
				.fn()
				.mockResolvedValue(
					profile
						? { session: { user: { id: profile.id } }, user: { id: profile.id } }
						: { session: null, user: null }
				),
			supabase: {
				from: vi.fn().mockReturnValue({
					update: vi.fn().mockReturnThis(),
					eq: vi.fn().mockImplementation(function (this: Record<string, unknown>) {
						return this;
					}),
					then: undefined as never
				})
			}
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('admin approve action', () => {
	beforeEach(() => {
		ensureUserProfileMock.mockReset();
	});

	it('approves a pending drive and records the admin reviewer', async () => {
		const event = createVerificationEvent({ profile: adminProfile, action: 'approve' });

		const result = await actions.approve(event as never);

		expect(result).toEqual({ actionSuccess: 'Donation drive approved and published.' });

		const updateCall = event.locals.supabase.from('').update as ReturnType<typeof vi.fn>;
		expect(updateCall).toHaveBeenCalledWith(
			expect.objectContaining({ status: 'approved', reviewed_by: ADMIN_ID })
		);
		expect(event.locals.supabase.from('').eq).toHaveBeenCalledWith('status', 'pending');
	});

	it('rejects a non-admin verification attempt and records no decision', async () => {
		const event = createVerificationEvent({ profile: regularUserProfile, action: 'approve' });

		const result = (await actions.approve(event as never)) as { status: number };

		expect(result.status).toBe(403);
		expect(event.locals.supabase.from).not.toHaveBeenCalled();
	});

	it('rejects an unauthenticated verification attempt', async () => {
		await expect(
			actions.approve(createVerificationEvent({ profile: null, action: 'approve' }) as never)
		).rejects.toMatchObject({ status: 303 });
	});

	it('fails with 400 when the drive ID is missing', async () => {
		const result = (await actions.approve(
			createVerificationEvent({ profile: adminProfile, action: 'approve', driveId: null }) as never
		)) as { status: number };

		expect(result.status).toBe(400);
	});
});

describe('admin reject action', () => {
	beforeEach(() => {
		ensureUserProfileMock.mockReset();
	});

	it('rejects a pending drive and records the admin reviewer', async () => {
		const event = createVerificationEvent({ profile: adminProfile, action: 'reject' });

		const result = await actions.reject(event as never);

		expect(result).toEqual({ actionSuccess: 'Donation drive rejected and kept unpublished.' });

		const updateCall = event.locals.supabase.from('').update as ReturnType<typeof vi.fn>;
		expect(updateCall).toHaveBeenCalledWith(
			expect.objectContaining({ status: 'rejected', reviewed_by: ADMIN_ID })
		);
	});

	it('rejects a non-admin verification attempt and records no decision', async () => {
		const event = createVerificationEvent({ profile: regularUserProfile, action: 'reject' });

		const result = (await actions.reject(event as never)) as { status: number };

		expect(result.status).toBe(403);
		expect(event.locals.supabase.from).not.toHaveBeenCalled();
	});

	it('rejects an unauthenticated verification attempt', async () => {
		await expect(
			actions.reject(createVerificationEvent({ profile: null, action: 'reject' }) as never)
		).rejects.toMatchObject({ status: 303 });
	});
});

/**
 * Regression tests for dashboard-level admin deletion.
 *
 * Root cause fixed here: the delete action previously existed only on the
 * verification view, so admins had no delete control on the dashboard where
 * drives are listed.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { actions as listingActions } from '../../../src/routes/activities/+page.server';
import { deleteDonationDrive } from '../../../src/lib/server/activities';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

vi.mock('../../../src/lib/server/activities', () => ({
	listDonationDrives: vi.fn().mockResolvedValue([]),
	listDonationDrivesByStatus: vi.fn().mockResolvedValue([]),
	getParticipationCounts: vi.fn().mockResolvedValue(new Map()),
	deleteDonationDrive: vi.fn(),
	hasUserJoined: vi.fn(),
	joinDonationDrive: vi.fn(),
	withdrawFromDonationDrive: vi.fn(),
	getDonationDrive: vi.fn()
}));

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const DRIVE_ID = '50000000-0000-4000-8000-000000000001';

function createProfile(role: UserProfile['role']): UserProfile {
	return { id: '20000000-0000-4000-8000-000000000001', role, communityId: null, organisationId: null };
}

function createDeleteEvent(profile: UserProfile | null) {
	ensureUserProfileMock.mockResolvedValue(profile);
	const url = new URL(`http://localhost/activities?id=${DRIVE_ID}`);

	return {
		params: {},
		request: new Request(url, { method: 'POST' }),
		url,
		locals: {
			safeGetSession: vi.fn().mockResolvedValue({
				session: profile ? { user: { id: profile.id } } : null,
				user: profile ? { id: profile.id } : null
			}),
			supabase: {}
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('dashboard delete action (?/delete on /activities)', () => {
	beforeEach(() => {
		ensureUserProfileMock.mockReset();
		vi.mocked(deleteDonationDrive).mockReset();
	});

	it('deletes a drive when an admin confirms on the dashboard', async () => {
		vi.mocked(deleteDonationDrive).mockResolvedValue(null);

		const result = await listingActions.delete(createDeleteEvent(createProfile('admin')) as never);

		expect(result).toEqual({ deleteSuccess: 'Donation drive deleted.' });
		expect(deleteDonationDrive).toHaveBeenCalledWith({}, createProfile('admin'), DRIVE_ID);
	});

	it('refuses a non-admin dashboard delete without touching the database', async () => {
		const result = (await listingActions.delete(
			createDeleteEvent(createProfile('user')) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(deleteDonationDrive).not.toHaveBeenCalled();
	});

	it('refuses an NGO dashboard delete attempt', async () => {
		const result = (await listingActions.delete(
			createDeleteEvent(createProfile('ngo')) as never
		)) as { status: number };

		expect(result.status).toBe(403);
	});

	it('redirects an unauthenticated dashboard delete to sign-in', async () => {
		await expect(
			listingActions.delete(createDeleteEvent(null) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(deleteDonationDrive).not.toHaveBeenCalled();
	});

	it('surfaces the failure message without claiming success', async () => {
		vi.mocked(deleteDonationDrive).mockResolvedValue(
			'We could not delete the donation drive. Please try again.'
		);

		const result = (await listingActions.delete(
			createDeleteEvent(createProfile('admin')) as never
		)) as { status: number; data: { deleteError: string } };

		expect(result.status).toBe(500);
		expect(result.data.deleteError).toBe(
			'We could not delete the donation drive. Please try again.'
		);
	});
});

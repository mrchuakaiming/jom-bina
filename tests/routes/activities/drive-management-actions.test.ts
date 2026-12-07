/**
 * Tests for the admin drive deletion action and participation count wiring.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { actions as verifyActions } from '../../../src/routes/activities/verify/+page.server';
import { load as listingLoad } from '../../../src/routes/activities/+page.server';
import {
	deleteDonationDrive,
	listDonationDrives,
	listDonationDrivesByStatus,
	getParticipationCounts
} from '../../../src/lib/server/activities';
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
const ADMIN_ID = '20000000-0000-4000-8000-000000000006';

function createProfile(role: UserProfile['role']): UserProfile {
	return { id: '20000000-0000-4000-8000-000000000001', role, communityId: null, organisationId: null };
}

function createVerifyEvent(profile: UserProfile | null) {
	ensureUserProfileMock.mockResolvedValue(profile);
	const url = new URL(`http://localhost/activities/verify?id=${DRIVE_ID}`);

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

function createListingEvent(profile: UserProfile | null) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		params: {},
		request: new Request('http://localhost/activities', { method: 'GET' }),
		url: new URL('http://localhost/activities'),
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

describe('admin delete action', () => {
	beforeEach(() => {
		ensureUserProfileMock.mockReset();
		vi.mocked(deleteDonationDrive).mockReset();
	});

	it('deletes a drive as an admin and confirms the deletion', async () => {
		vi.mocked(deleteDonationDrive).mockResolvedValue(null);

		const result = await verifyActions.delete(createVerifyEvent(createProfile('admin')) as never);

		expect(result).toEqual({ actionSuccess: 'Donation drive deleted.' });
		expect(deleteDonationDrive).toHaveBeenCalledWith({}, createProfile('admin'), DRIVE_ID);
	});

	it('rejects a non-admin delete attempt without touching the database', async () => {
		const result = (await verifyActions.delete(
			createVerifyEvent(createProfile('user')) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(deleteDonationDrive).not.toHaveBeenCalled();
	});

	it('redirects an unauthenticated delete attempt to sign-in', async () => {
		await expect(
			verifyActions.delete(createVerifyEvent(null) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(deleteDonationDrive).not.toHaveBeenCalled();
	});

	it('surfaces the failure message without claiming success', async () => {
		vi.mocked(deleteDonationDrive).mockResolvedValue(
			'We could not delete the donation drive. Please try again.'
		);

		const result = (await verifyActions.delete(
			createVerifyEvent(createProfile('admin')) as never
		)) as { status: number; data: { error: string } };

		expect(result.status).toBe(500);
		expect(result.data.error).toBe('We could not delete the donation drive. Please try again.');
	});
});

describe('listing participation counts', () => {
	beforeEach(() => {
		ensureUserProfileMock.mockReset();
	});

	it('requests counts for an NGO\u2019s own submissions but not the public list', async () => {
		const ownDrive = { id: DRIVE_ID, status: 'pending' };
		vi.mocked(listDonationDrives).mockResolvedValue([]);
		vi.mocked(listDonationDrivesByStatus).mockResolvedValue([ownDrive] as never);
		vi.mocked(getParticipationCounts).mockResolvedValue(new Map([[DRIVE_ID, 7]]));

		const result = await listingLoad(createListingEvent(createProfile('ngo')) as never);

		expect(getParticipationCounts).toHaveBeenCalledWith({}, [DRIVE_ID]);
		expect(result.participationCounts[DRIVE_ID]).toBe(7);
	});

	it('requests counts for the published list for admins', async () => {
		const publishedDrive = { id: DRIVE_ID, status: 'approved' };
		vi.mocked(listDonationDrives).mockResolvedValue([publishedDrive] as never);
		vi.mocked(getParticipationCounts).mockResolvedValue(new Map([[DRIVE_ID, 3]]));

		const result = await listingLoad(createListingEvent(createProfile('admin')) as never);

		expect(getParticipationCounts).toHaveBeenCalledWith({}, [DRIVE_ID]);
		expect(result.participationCounts[DRIVE_ID]).toBe(3);
	});

	it('does not request counts for regular users', async () => {
		vi.mocked(listDonationDrives).mockResolvedValue([]);

		await listingLoad(createListingEvent(createProfile('user')) as never);

		expect(getParticipationCounts).not.toHaveBeenCalled();
	});
});

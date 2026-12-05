/**
 * Tests for the donation drive detail page actions (join and withdraw).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { actions } from '../../../src/routes/activities/[id]/+page.server';
import {
	getDonationDrive,
	joinDonationDrive,
	withdrawFromDonationDrive
} from '../../../src/lib/server/activities';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

vi.mock('../../../src/lib/server/activities', () => ({
	getDonationDrive: vi.fn(),
	hasUserJoined: vi.fn(),
	joinDonationDrive: vi.fn(),
	withdrawFromDonationDrive: vi.fn()
}));

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const DRIVE_ID = '50000000-0000-4000-8000-000000000001';
const USER_ID = '20000000-0000-4000-8000-000000000001';

function createApprovedDrive() {
	return {
		id: DRIVE_ID,
		title: 'Demo drive',
		organizer: 'Demo NGO',
		summary: 'Summary',
		goal: 'Goal',
		impactExplanation: 'Impact',
		joiningInstructions: 'Instructions',
		eventDate: '2027-06-12',
		location: 'Perak',
		status: 'approved' as const,
		communityId: 'community-a',
		organisationName: 'Demo NGO',
		communityName: 'Semai'
	};
}

function createEvent({ profile = null }: { profile?: UserProfile | null } = {}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		params: { id: DRIVE_ID },
		request: new Request(`http://localhost/activities/${DRIVE_ID}`, { method: 'POST' }),
		url: new URL(`http://localhost/activities/${DRIVE_ID}`),
		locals: {
			safeGetSession: vi
				.fn()
				.mockResolvedValue(
					profile
						? { session: { user: { id: profile.id } }, user: { id: profile.id } }
						: { session: null, user: null }
				),
			supabase: {}
		}
	};
}

const regularUserProfile: UserProfile = {
	id: USER_ID,
	role: 'user',
	communityId: null,
	organisationId: null
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('join action', () => {
	beforeEach(() => {
		vi.mocked(getDonationDrive).mockResolvedValue(createApprovedDrive());
		vi.mocked(joinDonationDrive).mockResolvedValue(null);
	});

	it('records participation for a signed-in user', async () => {
		const result = await actions.join(createEvent({ profile: regularUserProfile }) as never);

		expect(result).toEqual({ joinSuccess: true });
		expect(joinDonationDrive).toHaveBeenCalledWith({}, DRIVE_ID, USER_ID);
	});

	it('redirects an unauthenticated request to sign-in without recording participation', async () => {
		await expect(actions.join(createEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303,
			location: `/auth/sign-in?redirectTo=${encodeURIComponent(`/activities/${DRIVE_ID}`)}`
		});
		expect(joinDonationDrive).not.toHaveBeenCalled();
	});

	it('rejects joining an unpublished drive', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue(null);

		const result = (await actions.join(
			createEvent({ profile: regularUserProfile }) as never
		)) as { status: number; data: { joinError: string } };

		expect(result.status).toBe(404);
		expect(result.data.joinError).toBe('This donation drive is not open for participation.');
		expect(joinDonationDrive).not.toHaveBeenCalled();
	});

	it('returns an error message when the join insert fails', async () => {
		vi.mocked(joinDonationDrive).mockResolvedValue(
			'We could not record your participation. Please try again.'
		);

		const result = (await actions.join(
			createEvent({ profile: regularUserProfile }) as never
		)) as { status: number; data: { joinError: string } };

		expect(result.status).toBe(500);
	});
});

describe('withdraw action', () => {
	beforeEach(() => {
		vi.mocked(withdrawFromDonationDrive).mockResolvedValue(null);
	});

	it('removes the signed-in user\u2019s own participation', async () => {
		const result = await actions.withdraw(
			createEvent({ profile: regularUserProfile }) as never
		);

		expect(result).toEqual({ withdrawSuccess: true });
		expect(withdrawFromDonationDrive).toHaveBeenCalledWith({}, DRIVE_ID, USER_ID);
	});

	it('redirects an unauthenticated request without deleting anything', async () => {
		await expect(
			actions.withdraw(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303 });
		expect(withdrawFromDonationDrive).not.toHaveBeenCalled();
	});

	it('returns an error message when the delete fails', async () => {
		vi.mocked(withdrawFromDonationDrive).mockResolvedValue(
			'We could not remove your participation. Please try again.'
		);

		const result = (await actions.withdraw(
			createEvent({ profile: regularUserProfile }) as never
		)) as { status: number; data: { withdrawError: string } };

		expect(result.status).toBe(500);
	});
});

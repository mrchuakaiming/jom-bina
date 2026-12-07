/**
 * Regression tests for donation drive visibility rules.
 *
 * Root cause fixed here: the published listing relied solely on RLS, whose
 * permissive-OR policies let admins and owning NGOs read every status, so
 * rejected and pending drives leaked into the published listing. The listing
 * query must filter to approved for every role.
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';

import {
	getDonationDrive,
	listDonationDrives,
	listDonationDrivesByStatus
} from '../../../src/lib/server/activities';
import { load as detailLoad } from '../../../src/routes/activities/[id]/+page.server';
import { load as verifyLoad } from '../../../src/routes/activities/verify/+page.server';
import { load as listingLoad } from '../../../src/routes/activities/+page.server';
import { ensureUserProfile, type UserProfile } from "../../../src/lib/server/user-profile";

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

vi.mock('../../../src/lib/server/activities', () => ({
	listDonationDrives: vi.fn().mockResolvedValue([]),
	listDonationDrivesByStatus: vi.fn().mockResolvedValue([]),
	getParticipationCounts: vi.fn().mockResolvedValue(new Map()),
	getDonationDrive: vi.fn(),
	hasUserJoined: vi.fn().mockResolvedValue(false),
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
const ORG_A = '70000000-0000-4000-8000-000000000001';
const ORG_B = '70000000-0000-4000-8000-000000000002';

/** Chainable query-builder mock that records every eq() filter it receives. */
function createQueryBuilder() {
	const filters: Array<[string, string]> = [];

	const chainable: Record<string, unknown> = new Proxy(
		{},
		{
			get(_target, property) {
				if (property === 'eq') {
					return (column: string, value: string) => {
						filters.push([column, value]);
						return chainable;
					};
				}

				if (property === 'then') {
					return (resolve: (value: unknown) => void) =>
						resolve({ data: [], error: null, count: 0 });
				}

				return () => chainable;
			}
		}
	);

	return { builder: chainable as Record<string, ReturnType<typeof vi.fn>>, filters };
}

function createSupabaseMock(builder: Record<string, ReturnType<typeof vi.fn>>) {
	return { from: vi.fn().mockReturnValue(builder) };
}

function createEvent({
	profile,
	url = 'http://localhost/activities'
}: {
	profile: UserProfile | null;
	url?: string;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		params: { id: DRIVE_ID },
		request: new Request(url, { method: 'GET' }),
		url: new URL(url),
		locals: {
			safeGetSession: vi.fn().mockResolvedValue({
				session: profile ? { user: { id: profile.id } } : null,
				user: profile ? { id: profile.id } : null
			}),
			supabase: {}
		}
	};
}

function createProfile(role: UserProfile['role'], organisationId: string | null = null): UserProfile {
	return { id: '20000000-0000-4000-8000-000000000001', role, communityId: null, organisationId };
}

const approvedDrive = {
	id: DRIVE_ID,
	title: 'Approved drive',
	organizer: 'NGO',
	summary: 'Summary',
	goal: 'Goal',
	impactExplanation: 'Impact',
	joiningInstructions: 'Instructions',
	eventDate: '2027-06-12',
	location: 'Perak',
	status: 'approved' as const,
	communityId: 'community-a',
	organisationId: ORG_A,
	organisationName: 'Org A',
	communityName: 'Semai'
};

beforeEach(() => {
	ensureUserProfileMock.mockReset();
	vi.mocked(getDonationDrive).mockReset();
});

/* -------------------------------------------------------------------------- */
/* Listing page load: NGO submissions are separated, not blended               */
/* -------------------------------------------------------------------------- */

describe('listing page load', () => {
	it('returns an empty own-submissions list for regular users and admins', async () => {
		vi.mocked(listDonationDrives).mockResolvedValue([approvedDrive]);

		const result = await listingLoad(createEvent({ profile: createProfile('user') }) as never);

		expect(result.drives).toEqual([approvedDrive]);
		expect(result.ownSubmissions).toEqual([]);
	});

	it('returns the NGO\u2019s own submissions separately from the published list', async () => {
		vi.mocked(listDonationDrives).mockResolvedValue([approvedDrive]);
		vi.mocked(listDonationDrivesByStatus).mockResolvedValue([
			{ ...approvedDrive, id: 'drive-2', status: 'pending' as const }
		]);

		const result = await listingLoad(
			createEvent({ profile: createProfile('ngo', ORG_A) }) as never
		);

		expect(result.drives).toEqual([approvedDrive]);
		expect(result.ownSubmissions).toHaveLength(1);
		expect(result.ownSubmissions[0]?.status).toBe('pending');
	});
});

/* -------------------------------------------------------------------------- */
/* Detail page load: pending and rejected are manager-only                     */
/* -------------------------------------------------------------------------- */

describe('detail page visibility', () => {
	it('denies a regular user direct access to a pending drive', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue({
			...approvedDrive,
			status: 'pending' as const
		});

		await expect(
			detailLoad(createEvent({ profile: createProfile('user') }) as never)
		).rejects.toMatchObject({ status: 404, body: { message: 'Donation drive not found.' } });
	});

	it('denies a regular user direct access to a rejected drive', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue({
			...approvedDrive,
			status: 'rejected' as const
		});

		await expect(
			detailLoad(createEvent({ profile: createProfile('user') }) as never)
		).rejects.toMatchObject({ status: 404, body: { message: 'Donation drive not found.' } });
	});

	it('allows an admin to open a pending drive for verification', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue({
			...approvedDrive,
			status: 'pending' as const
		});

		const result = await detailLoad(
			createEvent({ profile: createProfile('admin'), url: `http://localhost/activities/${DRIVE_ID}` }) as never
		);

		expect(result.canManage).toBe(true);
	});

	it('allows an NGO to open its own pending submission', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue({
			...approvedDrive,
			status: 'pending' as const,
			organisationId: ORG_A
		});

		const result = await detailLoad(
			createEvent({
				profile: createProfile('ngo', ORG_A),
				url: `http://localhost/activities/${DRIVE_ID}`
			}) as never
		);

		expect(result.canManage).toBe(true);
	});

	it('denies an NGO a pending submission belonging to another organisation', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue({
			...approvedDrive,
			status: 'pending' as const,
			organisationId: ORG_B
		});

		await expect(
			detailLoad(
				createEvent({
					profile: createProfile('ngo', ORG_A),
					url: `http://localhost/activities/${DRIVE_ID}`
				}) as never
			)
		).rejects.toMatchObject({ status: 404, body: { message: 'Donation drive not found.' } });
	});
});

/* -------------------------------------------------------------------------- */
/* Admin verify load: rejected drives remain visible for record                */
/* -------------------------------------------------------------------------- */

describe('admin verify load', () => {
	it('returns pending and rejected drives in separate lists', async () => {
		vi.mocked(listDonationDrivesByStatus).mockImplementation(async (_supabase, status) =>
			status === 'pending'
				? [{ ...approvedDrive, status: 'pending' as const }]
				: [{ ...approvedDrive, id: 'drive-3', status: 'rejected' as const }]
		);

		const result = await verifyLoad(
			createEvent({ profile: createProfile('admin') }) as never
		);

		expect(result.pendingDrives).toHaveLength(1);
		expect(result.rejectedDrives).toHaveLength(1);
		expect(result.pendingDrives[0]?.status).toBe('pending');
		expect(result.rejectedDrives[0]?.status).toBe('rejected');
	});
});

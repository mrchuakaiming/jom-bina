/**
 * Tests for the NGO donation drive create and edit actions.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { actions as createActions } from '../../../src/routes/activities/new/+page.server';
import { actions as editActions } from '../../../src/routes/activities/[id]/edit/+page.server';
import { getDonationDrive } from '../../../src/lib/server/activities';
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
const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';
const ORG_ID = '70000000-0000-4000-8000-000000000001';

const ngoProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000007',
	role: 'ngo',
	communityId: null,
	organisationId: ORG_ID
};

const regularUserProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

function createValidFormData(): FormData {
	const formData = new FormData();

	formData.set('communityId', COMMUNITY_ID);
	formData.set('title', 'Craft documentation fund');
	formData.set('summary', 'A community-led documentation drive.');
	formData.set('goal', 'Provide approved documentation materials.');
	formData.set('impactExplanation', 'Supports community-controlled records.');
	formData.set('joiningInstructions', 'Contact the organiser before attending.');
	formData.set('eventDate', '2027-04-17');
	formData.set('location', 'Sungai Bumbun, Pulau Carey');

	return formData;
}

function createEvent({
	profile,
	url = 'http://localhost/activities/new',
	formData = createValidFormData()
}: {
	profile: UserProfile | null;
	url?: string;
	formData?: FormData;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		params: { id: DRIVE_ID },
		request: new Request(url, { method: 'POST', body: formData }),
		url: new URL(url),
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
					select: vi.fn().mockReturnThis(),
					eq: vi.fn().mockReturnThis(),
					maybeSingle: vi
						.fn()
						.mockResolvedValue({ data: { name: 'Jom Bina Demo NGO' }, error: null }),
					insert: vi.fn().mockResolvedValue({ error: null }),
					update: vi.fn().mockReturnThis()
				})
			}
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('NGO create action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('rejects a submission with missing required fields', async () => {
		const result = (await createActions.create(
			createEvent({ profile: ngoProfile, formData: new FormData() }) as never
		)) as { status: number; data: { errors: Record<string, string> } };

		expect(result.status).toBe(400);
		expect(result.data.errors.title).toBeDefined();
		expect(result.data.errors.communityId).toBeDefined();
	});

	it('stores the drive as pending for the NGO\u2019s own organisation', async () => {
		const event = createEvent({ profile: ngoProfile }) as never & {
			locals: { supabase: { from: () => { insert: { mock: Function } } } }
		};

		await expect(createActions.create(event)).rejects.toMatchObject({
			status: 303,
			location: '/activities'
		});

		const insertCall = (event.locals.supabase.from('') as never as {
			insert: { mock: { calls: unknown[][] } };
		}).insert;
		const insertedRow = insertCall.mock.calls[0]?.[0] as Record<string, unknown>;

		expect(insertedRow).toMatchObject({
			organisation_id: ORG_ID,
			status: 'pending',
			organizer: 'Jom Bina Demo NGO'
		});
	});

	it('rejects a non-NGO profile attempting to create a drive', async () => {
		const result = (await createActions.create(
			createEvent({ profile: regularUserProfile }) as never
		)) as { status: number };

		expect(result.status).toBe(403);
	});

	it('redirects an unauthenticated request to sign-in', async () => {
		await expect(
			createActions.create(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303, location: '/auth/sign-in?redirectTo=%2Factivities%2Fnew' });
	});
});

describe('NGO edit action', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.mocked(getDonationDrive).mockResolvedValue({
			id: DRIVE_ID,
			title: 'Existing drive',
			organizer: 'Jom Bina Demo NGO',
			summary: 'Summary',
			goal: 'Goal',
			impactExplanation: 'Impact',
			joiningInstructions: 'Instructions',
			eventDate: null,
			location: 'Online',
			status: 'approved',
			communityId: COMMUNITY_ID,
			organisationName: 'Jom Bina Demo NGO',
			communityName: 'Semai'
		});
	});

	it('stores an own-organisation edit as pending verification', async () => {
		const event = createEvent({
			profile: ngoProfile,
			url: `http://localhost/activities/${DRIVE_ID}/edit`
		}) as never & { locals: { supabase: { from: () => Record<string, never> } } };

		await expect(editActions.update(event)).rejects.toMatchObject({
			status: 303,
			location: '/activities'
		});

		const updateCall = (event.locals.supabase.from('') as never as {
			update: { mock: { calls: unknown[][] } };
		}).update;
		const updatedRow = updateCall.mock.calls[0]?.[0] as Record<string, unknown>;

		expect(updatedRow).toMatchObject({
			organisation_id: ORG_ID,
			status: 'pending',
			reviewed_by: null,
			reviewed_at: null
		});
	});

	it('rejects editing when the drive is not visible to the organisation', async () => {
		vi.mocked(getDonationDrive).mockResolvedValue(null);

		const result = (await editActions.update(
			createEvent({
				profile: ngoProfile,
				url: `http://localhost/activities/${DRIVE_ID}/edit`
			}) as never
		)) as { status: number };

		expect(result.status).toBe(404);
	});

	it('rejects a non-NGO profile attempting to edit a drive', async () => {
		const result = (await editActions.update(
			createEvent({
				profile: regularUserProfile,
				url: `http://localhost/activities/${DRIVE_ID}/edit`
			}) as never
		)) as { status: number };

		expect(result.status).toBe(403);
	});

	it('rejects a submission with invalid field values', async () => {
		const formData = createValidFormData();
		formData.set('eventDate', 'not-a-date');

		const result = (await editActions.update(
			createEvent({
				profile: ngoProfile,
				url: `http://localhost/activities/${DRIVE_ID}/edit`,
				formData
			}) as never
		)) as { status: number; data: { errors: Record<string, string> } };

		expect(result.status).toBe(400);
		expect(result.data.errors.eventDate).toBeDefined();
	});
});

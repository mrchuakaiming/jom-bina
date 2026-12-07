/**
 * Tests for donation drive data-access functions.
 */
import { describe, expect, it, vi } from 'vitest';

import {
	getDonationDrive,
	hasUserJoined,
	joinDonationDrive,
	withdrawFromDonationDrive
} from '../../../src/lib/server/activities';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const DRIVE_ID = '50000000-0000-4000-8000-000000000001';
const USER_ID = '20000000-0000-4000-8000-000000000001';

const DRIVE_ROW = {
	id: DRIVE_ID,
	title: 'Community Nursery Support Drive (demo)',
	organizer: 'Jom Bina Demo NGO',
	summary: 'A sample activity card.',
	goal: 'Illustrative goal.',
	impact_explanation: 'Illustrative impact.',
	joining_instructions: 'Demo joining instructions.',
	event_date: '2027-06-12',
	location: 'Pos Dipang area, Perak',
	status: 'approved' as const,
	community_id: '10000000-0000-4000-8000-000000000002',
	organisations: [{ name: 'Jom Bina Demo NGO' }],
	communities: [{ name: 'Semai' }]
};

/**
 * Creates a chainable query-builder mock whose terminal `then` resolves with a
 * configurable result, mirroring how PostgREST builder chains are awaited.
 */
function createQueryBuilder(terminalResult: { data?: unknown; error?: unknown; count?: number }) {
	const builder: Record<string, ReturnType<typeof vi.fn>> = {};

	for (const methodName of ['select', 'eq', 'order', 'insert', 'delete', 'maybeSingle']) {
		builder[methodName] = vi.fn().mockReturnValue(builder);
	}

	builder.maybeSingle = vi.fn().mockResolvedValue({
		data: terminalResult.data ?? null,
		error: terminalResult.error ?? null
	});

	// Awaiting the builder itself (head-count queries) resolves the terminal result.
	(builder as unknown as { then: (resolve: (value: unknown) => void) => void }).then = (
		resolve
	) => {
		resolve({ data: null, error: terminalResult.error ?? null, count: terminalResult.count ?? 0 });
	};

	return builder;
}

function createSupabaseMock(builder: Record<string, ReturnType<typeof vi.fn>>) {
	return { from: vi.fn().mockReturnValue(builder) };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('getDonationDrive', () => {
	it('maps the database row to the drive shape with NGO and community names', async () => {
		const builder = createQueryBuilder({ data: DRIVE_ROW });
		const supabase = createSupabaseMock(builder);

		const drive = await getDonationDrive(supabase as never, DRIVE_ID);

		expect(drive).toMatchObject({
			id: DRIVE_ID,
			title: 'Community Nursery Support Drive (demo)',
			organisationName: 'Jom Bina Demo NGO',
			communityName: 'Semai',
			status: 'approved',
			eventDate: '2027-06-12',
			location: 'Pos Dipang area, Perak'
		});
	});

	it('maps object-shaped embedded relations, as PostgREST returns for FK embeds', async () => {
		// PostgREST returns many-to-one embeds such as `organisations ( name )`
		// as a single object, not an array; both shapes must resolve to the name.
		const objectShapedRow = {
			...DRIVE_ROW,
			organisations: { name: 'Jom Bina Demo NGO' },
			communities: { name: 'Semai' }
		};
		const builder = createQueryBuilder({ data: objectShapedRow });
		const supabase = createSupabaseMock(builder);

		const drive = await getDonationDrive(supabase as never, DRIVE_ID);

		expect(drive).toMatchObject({
			organisationName: 'Jom Bina Demo NGO',
			communityName: 'Semai'
		});
	});

	it('falls back to the organizer text when the organisation link is missing', async () => {
		const unlinkedRow = { ...DRIVE_ROW, organisation_id: null, organisations: null };
		const builder = createQueryBuilder({ data: unlinkedRow });
		const supabase = createSupabaseMock(builder);

		const drive = await getDonationDrive(supabase as never, DRIVE_ID);

		expect(drive).toMatchObject({ organisationName: 'Jom Bina Demo NGO' });
	});

	it('returns null when the drive is missing', async () => {
		const supabase = createSupabaseMock(createQueryBuilder({}));

		expect(await getDonationDrive(supabase as never, DRIVE_ID)).toBeNull();
	});

	it('returns null when the query fails', async () => {
		const builder = createQueryBuilder({ error: { message: 'database error' } });
		const supabase = createSupabaseMock(builder);

		expect(await getDonationDrive(supabase as never, DRIVE_ID)).toBeNull();
	});
});

describe('hasUserJoined', () => {
	it('returns true when a participation record exists', async () => {
		const builder = createQueryBuilder({ count: 1 });
		const supabase = createSupabaseMock(builder);

		expect(await hasUserJoined(supabase as never, DRIVE_ID, USER_ID)).toBe(true);
		expect(builder.eq).toHaveBeenCalledWith('user_id', USER_ID);
	});

	it('returns false when the user has not joined', async () => {
		const supabase = createSupabaseMock(createQueryBuilder({ count: 0 }));

		expect(await hasUserJoined(supabase as never, DRIVE_ID, USER_ID)).toBe(false);
	});

	it('returns false when the count query fails', async () => {
		const supabase = createSupabaseMock(createQueryBuilder({ error: { message: 'failed' } }));

		expect(await hasUserJoined(supabase as never, DRIVE_ID, USER_ID)).toBe(false);
	});
});

describe('joinDonationDrive', () => {
	it('inserts the participation record and returns no error', async () => {
		const builder = createQueryBuilder({});
		const supabase = createSupabaseMock(builder);

		const result = await joinDonationDrive(supabase as never, DRIVE_ID, USER_ID);

		expect(result).toBeNull();
		expect(builder.insert).toHaveBeenCalledWith({ activity_id: DRIVE_ID, user_id: USER_ID });
	});

	it('treats a duplicate-key conflict as an idempotent success', async () => {
		const builder = createQueryBuilder({});
		builder.insert.mockReturnValue({
			...builder,
			then: (resolve: (value: unknown) => void) =>
				resolve({ data: null, error: { code: '23505', message: 'duplicate key' } })
		});
		const supabase = createSupabaseMock(builder);

		expect(await joinDonationDrive(supabase as never, DRIVE_ID, USER_ID)).toBeNull();
	});

	it('returns a user-facing error for other insert failures', async () => {
		const builder = createQueryBuilder({});
		builder.insert.mockReturnValue({
			...builder,
			then: (resolve: (value: unknown) => void) =>
				resolve({ data: null, error: { code: '42501', message: 'RLS denied' } })
		});
		const supabase = createSupabaseMock(builder);

		expect(await joinDonationDrive(supabase as never, DRIVE_ID, USER_ID)).not.toBeNull();
	});
});

describe('withdrawFromDonationDrive', () => {
	it('deletes only the calling user\u2019s own participation record', async () => {
		const builder = createQueryBuilder({});
		const supabase = createSupabaseMock(builder);

		const result = await withdrawFromDonationDrive(supabase as never, DRIVE_ID, USER_ID);

		expect(result).toBeNull();
		expect(builder.delete).toHaveBeenCalled();
		expect(builder.eq).toHaveBeenCalledWith('activity_id', DRIVE_ID);
		expect(builder.eq).toHaveBeenCalledWith('user_id', USER_ID);
	});

	it('returns a user-facing error when the delete fails', async () => {
		const builder = createQueryBuilder({});
		builder.eq.mockReturnValue({
			...builder,
			then: (resolve: (value: unknown) => void) =>
				resolve({ data: null, error: { message: 'delete denied' } })
		});
		const supabase = createSupabaseMock(builder);

		const result = await withdrawFromDonationDrive(supabase as never, DRIVE_ID, USER_ID);

		expect(result).toBe('We could not remove your participation. Please try again.');
	});
});

/**
 * Tests for steward festival repository write operations.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import type { PermissionProfile } from '../../../src/lib/domain/permissions';
import {
	createFestival,
	deleteFestival,
	FestivalRepositoryError,
	getFestivalForManagement,
	getStewardFestivals,
	requireFestivalManagementScope,
	updateFestival
} from '../../../src/lib/server/repositories/festival-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const stewardProfileA: PermissionProfile = {
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000001',
	organisationId: null
};

const stewardProfileB: PermissionProfile = {
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000002',
	organisationId: null
};

const userProfile: PermissionProfile = {
	role: 'user',
	communityId: null,
	organisationId: null
};

const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';

const validInput = {
	name: 'Semai Community Arts Gathering (demo)',
	description: 'A community-led arts gathering.',
	howItIsCelebrated: 'The community decides the shared programme.',
	eventDate: '2027-05-22',
	season: null,
	imagePath: null,
	communityId: stewardProfileA.communityId
};

function createFestivalRow(overrides: Record<string, unknown> = {}) {
	return {
		id: FESTIVAL_ID,
		community_id: '10000000-0000-4000-8000-000000000002',
		name: 'Semai Community Arts Gathering (demo)',
		event_date: '2027-05-22',
		season: null,
		description: 'A community-led arts gathering.',
		how_it_is_celebrated: 'The community decides the shared programme.',
		image_path: null as string | null,
		...overrides
	};
}

function createSelectSingleResult(id: string) {
	return { data: { id }, error: null };
}

/**
 * Builds a Supabase query-builder mock that supports the chained calls used by
 * the repository: from().insert().select().single(), from().select().eq()...
 * .maybeSingle(), and from().update().eq().
 */
function createQueryBuilder(finalResult: { data: unknown; error: unknown }) {
	const builder: Record<string, unknown> = {};
	const chain = () => builder;

	builder.insert = vi.fn().mockReturnValue({
		select: vi.fn().mockReturnValue({
			single: vi.fn().mockResolvedValue(finalResult)
		})
	});
	builder.select = vi.fn().mockReturnValue(chain());
	builder.eq = vi.fn().mockReturnValue(chain());
	builder.order = vi.fn().mockResolvedValue(finalResult);
	builder.maybeSingle = vi.fn().mockResolvedValue(finalResult);
	builder.single = vi.fn().mockResolvedValue(finalResult);
	builder.update = vi.fn().mockReturnValue(chain());
	builder.delete = vi.fn().mockReturnValue(chain());

	return builder as never;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('requireFestivalManagementScope', () => {
	it('allows a steward for their linked community', () => {
		expect(() =>
			requireFestivalManagementScope(stewardProfileA, stewardProfileA.communityId as string)
		).not.toThrow();
	});

	it('rejects a steward for another community', () => {
		expect(() =>
			requireFestivalManagementScope(stewardProfileA, stewardProfileB.communityId as string)
		).toThrow(FestivalRepositoryError);
	});

	it('rejects a non-steward profile', () => {
		expect(() =>
			requireFestivalManagementScope(userProfile, stewardProfileA.communityId as string)
		).toThrow(FestivalRepositoryError);
	});
});

describe('getStewardFestivals', () => {
	it('loads festivals scoped to the steward community', async () => {
		const builder = createQueryBuilder({
			data: [createFestivalRow({ community_id: stewardProfileA.communityId })],
			error: null
		});
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const festivals = await getStewardFestivals(supabase as never, stewardProfileA);

		expect(supabase.from).toHaveBeenCalledWith('festivals');
		expect(festivals).toEqual([
			{
				id: FESTIVAL_ID,
				communityId: stewardProfileA.communityId,
				name: 'Semai Community Arts Gathering (demo)',
				eventDate: '2027-05-22',
				season: null,
				description: 'A community-led arts gathering.',
				howItIsCelebrated: 'The community decides the shared programme.',
				imagePath: null
			}
		]);
	});

	it('rejects a profile without steward scope', async () => {
		const builder = createQueryBuilder({ data: [], error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(getStewardFestivals(supabase as never, userProfile)).rejects.toThrow(
			FestivalRepositoryError
		);
	});

	it('throws a repository error when the query fails', async () => {
		const builder = createQueryBuilder({ data: null, error: { message: 'rejected' } });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(getStewardFestivals(supabase as never, stewardProfileA)).rejects.toThrow(
			FestivalRepositoryError
		);
	});
});

describe('getFestivalForManagement', () => {
	it('rejects a malformed festival ID without querying', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(getFestivalForManagement(supabase as never, 'not-a-uuid')).rejects.toThrow(
			FestivalRepositoryError
		);
		expect(supabase.from).not.toHaveBeenCalled();
	});

	it('maps a returned row to the steward festival shape', async () => {
		const builder = createQueryBuilder({ data: createFestivalRow(), error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const festival = await getFestivalForManagement(supabase as never, FESTIVAL_ID);

		expect(festival?.id).toBe(FESTIVAL_ID);
		expect(festival?.communityId).toBe('10000000-0000-4000-8000-000000000002');
	});
});

describe('createFestival', () => {
	it('inserts the festival with the trusted community ID and returns its ID', async () => {
		const builder = createQueryBuilder(createSelectSingleResult(FESTIVAL_ID));
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const createdId = await createFestival(supabase as never, validInput);

		expect(createdId).toBe(FESTIVAL_ID);
		expect(builder.insert).toHaveBeenCalledWith(
			expect.objectContaining({
				community_id: validInput.communityId,
				name: validInput.name,
				event_date: validInput.eventDate,
				season: validInput.season,
				image_path: validInput.imagePath
			})
		);
	});

	it('throws a repository error when the insert is rejected', async () => {
		const builder = createQueryBuilder({ data: null, error: { message: 'rls denied' } });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(createFestival(supabase as never, validInput)).rejects.toThrow(
			FestivalRepositoryError
		);
	});
});

describe('updateFestival', () => {
	it('updates the steward own-community festival in place', async () => {
		// The existing row belongs to the steward's community.
		const builder = createQueryBuilder({
			data: createFestivalRow({ community_id: stewardProfileA.communityId }),
			error: null
		});
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await updateFestival(supabase as never, FESTIVAL_ID, stewardProfileA, validInput);

		expect(builder.update).toHaveBeenCalledWith(
			expect.objectContaining({
				name: validInput.name,
				event_date: validInput.eventDate,
				season: validInput.season,
				image_path: validInput.imagePath
			})
		);
	});

	it('rejects a steward editing another community festival without updating', async () => {
		const builder = createQueryBuilder({ data: createFestivalRow(), error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(
			updateFestival(
				supabase as never,
				FESTIVAL_ID,
				stewardProfileA,
				// A forged community ID matching the steward cannot retarget the
				// edit: the existing row's community decides the scope.
				{ ...validInput, communityId: stewardProfileA.communityId as string }
			)
		).rejects.toThrow(FestivalRepositoryError);

		expect(builder.update).not.toHaveBeenCalled();
	});

	it('rejects an edit for an unknown festival', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(
			updateFestival(supabase as never, FESTIVAL_ID, stewardProfileA, validInput)
		).rejects.toThrow(FestivalRepositoryError);
	});

	it('rejects a malformed festival ID before any query', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(
			updateFestival(supabase as never, 'not-a-uuid', stewardProfileA, validInput)
		).rejects.toThrow(FestivalRepositoryError);
	});
});

describe('deleteFestival', () => {
	it('deletes the steward own-community festival', async () => {
		const builder = createQueryBuilder({
			data: createFestivalRow({ community_id: stewardProfileA.communityId }),
			error: null
		});
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await deleteFestival(supabase as never, FESTIVAL_ID, stewardProfileA);

		expect(builder.delete).toHaveBeenCalled();
	});

	it('rejects a steward deleting another community festival without deleting', async () => {
		const builder = createQueryBuilder({ data: createFestivalRow(), error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(
			deleteFestival(supabase as never, FESTIVAL_ID, stewardProfileA)
		).rejects.toThrow(FestivalRepositoryError);

		expect(builder.delete).not.toHaveBeenCalled();
	});

	it('rejects a non-steward profile without deleting', async () => {
		const builder = createQueryBuilder({
			data: createFestivalRow({ community_id: stewardProfileA.communityId }),
			error: null
		});
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(deleteFestival(supabase as never, FESTIVAL_ID, userProfile)).rejects.toThrow(
			FestivalRepositoryError
		);

		expect(builder.delete).not.toHaveBeenCalled();
	});

	it('rejects a deletion for an unknown festival', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(deleteFestival(supabase as never, FESTIVAL_ID, stewardProfileA)).rejects.toThrow(
			FestivalRepositoryError
		);
	});

	it('rejects a malformed festival ID before any query', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(deleteFestival(supabase as never, 'not-a-uuid', stewardProfileA)).rejects.toThrow(
			FestivalRepositoryError
		);

		expect(supabase.from).not.toHaveBeenCalled();
	});

	it('throws a repository error when the delete is rejected', async () => {
		// The lookup chain uses the shared builder; the delete itself is
		// rejected by the database after the scope check passes.
		const builder = createQueryBuilder({
			data: createFestivalRow({ community_id: stewardProfileA.communityId }),
			error: null
		});
		const from = vi.fn(() => builder);
		builder.delete = vi.fn().mockReturnValue({
			eq: vi.fn().mockResolvedValue({ data: null, error: { message: 'rls denied' } })
		});
		const supabase = { from };

		await expect(deleteFestival(supabase as never, FESTIVAL_ID, stewardProfileA)).rejects.toThrow(
			FestivalRepositoryError
		);
	});
});

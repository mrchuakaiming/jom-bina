/**
 * Tests for the festival repository detail lookup.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import {
	FestivalRepositoryError,
	getFestivalById
} from '../../../src/lib/server/repositories/festival-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';

/** Builds a database-shaped festival row, as returned by Supabase. */
function createFestivalRow(overrides: Record<string, unknown> = {}) {
	return {
		id: FESTIVAL_ID,
		name: 'Semai Community Arts Gathering (demo)',
		community_id: '10000000-0000-4000-8000-000000000002',
		event_date: '2027-05-22',
		season: null,
		description: 'A community-led arts gathering.',
		how_it_is_celebrated: 'The community decides the shared programme.',
		image_path: null as string | null,
		communities: { name: 'Semai' },
		...overrides
	};
}

/**
 * Builds a Supabase query-builder mock for the detail lookup's chained
 * from().select().eq().maybeSingle() calls.
 */
function createSupabase(result: { data: unknown; error: unknown }) {
	const builder: Record<string, unknown> = {};
	const chain = () => builder;

	builder.select = vi.fn().mockReturnValue(chain());
	builder.eq = vi.fn().mockReturnValue(chain());
	builder.maybeSingle = vi.fn().mockResolvedValue(result);

	return { from: vi.fn().mockReturnValue(builder), builder };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('getFestivalById', () => {
	it('maps an exact-date row to a formatted date label and no image', async () => {
		const supabase = createSupabase({ data: createFestivalRow(), error: null });

		const festival = await getFestivalById(supabase as never, FESTIVAL_ID);

		expect(supabase.from).toHaveBeenCalledWith('festivals');
		expect(festival).toEqual({
			id: FESTIVAL_ID,
			name: 'Semai Community Arts Gathering (demo)',
			communityName: 'Semai',
			dateOrSeasonLabel: '22 May 2027',
			datedEventDate: '2027-05-22',
			seasonalDescription: null,
			description: 'A community-led arts gathering.',
			howItIsCelebrated: 'The community decides the shared programme.',
			imageUrl: null
		});
	});

	it('maps a seasonal row to its stored description without inventing a date', async () => {
		const supabase = createSupabase({
			data: createFestivalRow({
				id: '30000000-0000-4000-8000-000000000001',
				event_date: null,
				season: 'Around March–April; confirm the annual date with organisers',
				communities: { name: 'Mah Meri' }
			}),
			error: null
		});

		const festival = await getFestivalById(supabase as never, FESTIVAL_ID);

		expect(festival?.dateOrSeasonLabel).toBe(
			'Around March–April; confirm the annual date with organisers'
		);
	});

	it('builds a public image URL for a festival with an image path', async () => {
		const supabase = createSupabase({
			data: createFestivalRow({
				image_path: '10000000-0000-4000-8000-000000000002/gathering.jpg'
			}),
			error: null
		});

		const festival = await getFestivalById(supabase as never, FESTIVAL_ID);

		expect(festival?.imageUrl).toBe(
			'https://test.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000002/gathering.jpg'
		);
	});

	it('returns null image URL for an empty image path', async () => {
		const supabase = createSupabase({
			data: createFestivalRow({ image_path: '' }),
			error: null
		});

		const festival = await getFestivalById(supabase as never, FESTIVAL_ID);

		expect(festival?.imageUrl).toBeNull();
	});

	it('returns null without querying when the ID is not a UUID', async () => {
		const supabase = createSupabase({ data: null, error: null });

		const festival = await getFestivalById(supabase as never, 'not-a-uuid');

		expect(festival).toBeNull();
		expect(supabase.from).not.toHaveBeenCalled();
	});

	it('returns null when no festival matches the ID', async () => {
		const supabase = createSupabase({ data: null, error: null });

		const festival = await getFestivalById(supabase as never, FESTIVAL_ID);

		expect(festival).toBeNull();
	});

	it('throws a repository error when the query fails', async () => {
		const supabase = createSupabase({ data: null, error: { message: 'rejected' } });

		await expect(getFestivalById(supabase as never, FESTIVAL_ID)).rejects.toThrow(
			FestivalRepositoryError
		);
	});

	it('throws a repository error when the row has no community name', async () => {
		const supabase = createSupabase({
			data: createFestivalRow({ communities: null }),
			error: null
		});

		await expect(getFestivalById(supabase as never, FESTIVAL_ID)).rejects.toThrow(
			FestivalRepositoryError
		);
	});
});

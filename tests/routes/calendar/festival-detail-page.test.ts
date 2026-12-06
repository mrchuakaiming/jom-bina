/**
 * Tests for the festival detail server load.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

vi.mock('#lib/server/repositories/festival-repository', () => ({
	getFestivalById: vi.fn(),
	FestivalRepositoryError: class FestivalRepositoryError extends Error {}
}));

import {
	FestivalRepositoryError,
	getFestivalById
} from '#lib/server/repositories/festival-repository';
import { load } from '../../../src/routes/calendar/[id]/+page.server';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';

function createEvent(festivalId: string) {
	return {
		params: { id: festivalId },
		locals: {
			supabase: { marker: 'request-scoped-client' }
		}
	};
}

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

const datedFestival = createFestivalRow();

const seasonalFestival = createFestivalRow({
	id: '30000000-0000-4000-8000-000000000001',
	name: 'Hari Moyang (sample listing)',
	event_date: null,
	season: 'Around March–April; confirm the annual date with organisers',
	communities: { name: 'Mah Meri' }
});

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('GET /calendar/[id] load', () => {
	it('returns an exact-date festival mapped to its detail shape', async () => {
		vi.mocked(getFestivalById).mockResolvedValue({
			id: FESTIVAL_ID,
			name: datedFestival.name,
			communityName: 'Semai',
			dateOrSeasonLabel: '22 May 2027',
			datedEventDate: '2027-05-22',
			seasonalDescription: null,
			description: datedFestival.description,
			howItIsCelebrated: datedFestival.how_it_is_celebrated,
			imageUrl: null
		});

		const result = await load(createEvent(FESTIVAL_ID) as never);

		expect(getFestivalById).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			FESTIVAL_ID
		);
		expect(result.festival).toEqual({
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

	it('returns a seasonal festival with its stored description as the label', async () => {
		vi.mocked(getFestivalById).mockResolvedValue({
			id: seasonalFestival.id,
			name: seasonalFestival.name,
			communityName: 'Mah Meri',
			dateOrSeasonLabel: 'Around March–April; confirm the annual date with organisers',
			datedEventDate: null,
			seasonalDescription: 'Around March–April; confirm the annual date with organisers',
			description: seasonalFestival.description,
			howItIsCelebrated: seasonalFestival.how_it_is_celebrated,
			imageUrl: null
		});

		const result = await load(createEvent(seasonalFestival.id) as never);

		expect(result.festival?.dateOrSeasonLabel).toBe(
			'Around March–April; confirm the annual date with organisers'
		);
	});

	it('passes a festival with an image path through as a public image URL', async () => {
		vi.mocked(getFestivalById).mockResolvedValue({
			id: FESTIVAL_ID,
			name: datedFestival.name,
			communityName: 'Semai',
			dateOrSeasonLabel: '22 May 2027',
			datedEventDate: '2027-05-22',
			seasonalDescription: null,
			description: datedFestival.description,
			howItIsCelebrated: datedFestival.how_it_is_celebrated,
			imageUrl:
				'https://test.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000002/gathering.jpg'
		});

		const result = await load(createEvent(FESTIVAL_ID) as never);

		expect(result.festival?.imageUrl).toBe(
			'https://test.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000002/gathering.jpg'
		);
	});

	it('throws a 404 error when the festival ID is unknown', async () => {
		vi.mocked(getFestivalById).mockResolvedValue(null);

		await expect(load(createEvent(FESTIVAL_ID) as never)).rejects.toMatchObject({
			status: 404
		});
	});

	it('throws a 404 error when the festival ID is not a UUID', async () => {
		await expect(load(createEvent('not-a-uuid') as never)).rejects.toMatchObject({
			status: 404
		});
	});

	it('throws a 500 error when the festival cannot be loaded', async () => {
		vi.mocked(getFestivalById).mockRejectedValue(
			new FestivalRepositoryError('Unable to load this festival.')
		);

		await expect(load(createEvent(FESTIVAL_ID) as never)).rejects.toMatchObject({
			status: 500
		});
	});
});

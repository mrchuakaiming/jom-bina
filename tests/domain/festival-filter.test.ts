/**
 * Tests for community and month/year filtering of calendar festivals.
 */
import { describe, expect, it } from 'vitest';

import {
	filterDatedFestivals,
	filterSeasonalFestivals
} from '../../src/lib/domain/festival-filter';
import type { FestivalSummary } from '../../src/lib/features/festival-calendar/festival-calendar.types';

/* -------------------------------------------------------------------------- */
/* Fixtures                                                                   */
/* -------------------------------------------------------------------------- */

function festival(
	id: string,
	communityId: string,
	eventDate: string | null,
	season: string | null
): FestivalSummary {
	return {
		id,
		name: `Festival ${id}`,
		communityId,
		communityName: communityId === 'community-a' ? 'Mah Meri' : 'Semai',
		eventDate,
		season
	};
}

const festivals = [
	festival('dated-a-1', 'community-a', '2026-03-14', null),
	festival('dated-a-2', 'community-a', '2027-03-02', null),
	festival('dated-b-1', 'community-b', '2026-03-14', null),
	festival('dated-b-2', 'community-b', '2026-04-05', null),
	festival('seasonal-a', 'community-a', null, 'After the rice harvest'),
	festival('seasonal-b', 'community-b', null, 'Before the monsoon')
];

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('filterDatedFestivals', () => {
	it('returns every dated festival in the month when no community is selected', () => {
		const result = filterDatedFestivals(festivals, '2026-03', '');

		expect(result.map((item) => item.id)).toEqual(['dated-a-1', 'dated-b-1']);
	});

	it('returns only festivals of the selected community for the month (community-only)', () => {
		const result = filterDatedFestivals(festivals, '2026-03', 'community-b');

		expect(result.map((item) => item.id)).toEqual(['dated-b-1']);
	});

	it('returns only festivals in the selected month for the community (month/year-only)', () => {
		const result = filterDatedFestivals(festivals, '2027-03', '');

		expect(result.map((item) => item.id)).toEqual(['dated-a-2']);
	});

	it('combines community and month/year filters with AND logic', () => {
		const result = filterDatedFestivals(festivals, '2026-03', 'community-a');

		expect(result.map((item) => item.id)).toEqual(['dated-a-1']);
	});

	it('returns no dated festivals when nothing matches the combination', () => {
		const result = filterDatedFestivals(festivals, '2026-04', 'community-a');

		expect(result).toEqual([]);
	});

	it('never returns a seasonal festival for any month', () => {
		for (const month of ['2026-03', '2027-11', '1999-01']) {
			const result = filterDatedFestivals(festivals, month, '');

			expect(result.some((item) => item.eventDate === null)).toBe(false);
		}
	});

	it('keeps year boundaries distinct: same month in another year is not a match', () => {
		const result = filterDatedFestivals(festivals, '2026-03', 'community-a');

		expect(result.map((item) => item.id)).toEqual(['dated-a-1']);
		expect(filterDatedFestivals(festivals, '2027-03', 'community-a').map((item) => item.id)).toEqual([
			'dated-a-2'
		]);
	});
});

describe('filterSeasonalFestivals', () => {
	it('returns every seasonal festival when no community is selected', () => {
		const result = filterSeasonalFestivals(festivals, '');

		expect(result.map((item) => item.id)).toEqual(['seasonal-a', 'seasonal-b']);
	});

	it('returns only seasonal festivals of the selected community', () => {
		const result = filterSeasonalFestivals(festivals, 'community-a');

		expect(result.map((item) => item.id)).toEqual(['seasonal-a']);
	});

	it('ignores the selected month: seasonal entries are never month-matched', () => {
		const june = filterSeasonalFestivals(festivals, 'community-a');
		const december = filterSeasonalFestivals(festivals, 'community-a');

		expect(june).toEqual(december);
		expect(june.map((item) => item.season)).toEqual(['After the rice harvest']);
	});

	it('never returns a dated festival', () => {
		const result = filterSeasonalFestivals(festivals, '');

		expect(result.every((item) => item.eventDate === null)).toBe(true);
	});

	it('excludes a record that carries neither a date nor a season', () => {
		const incomplete = [...festivals, festival('incomplete', 'community-a', null, null)];

		expect(filterSeasonalFestivals(incomplete, '').map((item) => item.id)).not.toContain('incomplete');
		expect(filterDatedFestivals(incomplete, '2026-03', '').map((item) => item.id)).not.toContain(
			'incomplete'
		);
	});
});

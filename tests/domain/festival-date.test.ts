/**
 * Tests for festival date and season domain helpers.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
	formatEventDate,
	formatFestivalDateLabel,
	hasExactlyOneDateOrSeason,
	isSeasonalFestival,
	parseEventDate,
	splitFestivalsByDateKind
} from '../../src/lib/domain/festival-date';
import type { FestivalSummary } from '../../src/lib/features/festival-calendar/festival-calendar.types';

const originalTimezone = process.env.TZ;

function festival(
	id: string,
	eventDate: string | null,
	season: string | null
): FestivalSummary {
	return {
		id,
		name: `Festival ${id}`,
		communityId: '10000000-0000-4000-8000-000000000001',
		communityName: 'Mah Meri',
		eventDate,
		season
	};
}

afterEach(() => {
	// Restore the runner timezone so later suites are unaffected.
	if (originalTimezone === undefined) {
		delete process.env.TZ;
	} else {
		process.env.TZ = originalTimezone;
	}
});

/* -------------------------------------------------------------------------- */
/* Exact-date formatting                                                      */
/* -------------------------------------------------------------------------- */

describe('formatEventDate', () => {
	it('formats an exact date as a clear date-only label', () => {
		expect(formatEventDate('2027-05-22')).toBe('22 May 2027');
	});

	it('formats a date in a different month and year correctly', () => {
		expect(formatEventDate('2026-12-01')).toBe('1 December 2026');
	});

	it('formats January correctly without month indexing mistakes', () => {
		// A 0-vs-1 month index error would render January as December.
		expect(formatEventDate('2027-01-31')).toBe('31 January 2027');
	});

	it('returns null for a missing date', () => {
		expect(formatEventDate(null)).toBeNull();
	});

	it('returns null for a season text passed as a date', () => {
		expect(formatEventDate('Around March–April')).toBeNull();
	});

	it('returns null for a date with a time component', () => {
		// A date-plus-time value must not be silently truncated to a day.
		expect(formatEventDate('2027-05-22T15:30:00')).toBeNull();
	});

	it('returns null for an impossible calendar date', () => {
		expect(formatEventDate('2027-02-30')).toBeNull();
	});

	it('formats the same day number in every timezone', () => {
		const timezones = [
			'Asia/Kuala_Lumpur',
			'America/New_York',
			'Pacific/Auckland',
			'UTC'
		];
		const labels = new Set<string>();

		for (const timezone of timezones) {
			process.env.TZ = timezone;
			labels.add(formatEventDate('2027-05-22'));
		}

		expect(labels.size).toBe(1);
		expect([...labels][0]).toBe('22 May 2027');
	});
});

/* -------------------------------------------------------------------------- */
/* Date-only parsing and timezone safety                                      */
/* -------------------------------------------------------------------------- */

describe('parseEventDate', () => {
	it('parses a date-only string as midnight UTC', () => {
		const parsed = parseEventDate('2027-05-22');

		expect(parsed).not.toBeNull();
		expect(parsed?.toISOString()).toBe('2027-05-22T00:00:00.000Z');
	});

	it('keeps the same month and day in a timezone behind UTC', () => {
		process.env.TZ = 'America/New_York';

		expect(parseEventDate('2027-05-22')?.getUTCDate()).toBe(22);
	});

	it('keeps the same month and day in a timezone ahead of UTC', () => {
		process.env.TZ = 'Pacific/Auckland';

		expect(parseEventDate('2027-05-22')?.getUTCDate()).toBe(22);
	});

	it('returns null for a timestamp value', () => {
		expect(parseEventDate('2027-05-22T15:30:00Z')).toBeNull();
	});

	it('returns null for a date-only string with impossible values', () => {
		expect(parseEventDate('2027-13-01')).toBeNull();
		expect(parseEventDate('2027-00-10')).toBeNull();
	});

	it('returns null for blank input', () => {
		expect(parseEventDate('')).toBeNull();
	});
});

/* -------------------------------------------------------------------------- */
/* Date-or-season validation                                                  */
/* -------------------------------------------------------------------------- */

describe('hasExactlyOneDateOrSeason', () => {
	it('accepts an exact date with no season', () => {
		expect(hasExactlyOneDateOrSeason({ eventDate: '2027-05-22', season: null })).toBe(true);
	});

	it('accepts a season with no date', () => {
		expect(
			hasExactlyOneDateOrSeason({ eventDate: null, season: 'Around March–April' })
		).toBe(true);
	});

	it('rejects a record with both a date and a season', () => {
		expect(
			hasExactlyOneDateOrSeason({ eventDate: '2027-05-22', season: 'Around March–April' })
		).toBe(false);
	});

	it('rejects a record with neither a date nor a season', () => {
		expect(hasExactlyOneDateOrSeason({ eventDate: null, season: null })).toBe(false);
	});

	it('treats whitespace-only values as empty', () => {
		expect(hasExactlyOneDateOrSeason({ eventDate: '   ', season: null })).toBe(false);
		expect(hasExactlyOneDateOrSeason({ eventDate: null, season: '   ' })).toBe(false);
	});
});

/* -------------------------------------------------------------------------- */
/* Seasonal labels                                                            */
/* -------------------------------------------------------------------------- */

describe('formatFestivalDateLabel', () => {
	it('formats an exact-date festival without a seasonal label', () => {
		expect(
			formatFestivalDateLabel({ eventDate: '2027-05-22', season: null })
		).toBe('22 May 2027');
	});

	it('returns the stored seasonal description verbatim', () => {
		expect(
			formatFestivalDateLabel({
				eventDate: null,
				season: 'Around March–April; confirm the annual date with organisers'
			})
		).toBe('Around March–April; confirm the annual date with organisers');
	});

	it('trims surrounding whitespace from seasonal text', () => {
		expect(
			formatFestivalDateLabel({ eventDate: null, season: '  Harvest season  ' })
		).toBe('Harvest season');
	});

	it('returns null when both date and season are supplied', () => {
		expect(
			formatFestivalDateLabel({ eventDate: '2027-05-22', season: 'Around March' })
		).toBeNull();
	});

	it('returns null when neither date nor season is supplied', () => {
		expect(formatFestivalDateLabel({ eventDate: null, season: null })).toBeNull();
	});

	it('does not convert a lunar description into a Gregorian date', () => {
		const label = formatFestivalDateLabel({
			eventDate: null,
			season: 'Falls on a lunar-determined day, usually in May or June'
		});

		expect(label).toBe('Falls on a lunar-determined day, usually in May or June');
		// The label must not contain an invented exact date such as 2027-05-22.
		expect(label?.match(/\d{4}/)).toBeNull();
	});
});

describe('isSeasonalFestival', () => {
	it('recognises a seasonal festival without a date', () => {
		expect(isSeasonalFestival({ eventDate: null, season: 'Harvest season' })).toBe(true);
	});

	it('does not treat an exact-date festival as seasonal', () => {
		expect(isSeasonalFestival({ eventDate: '2027-05-22', season: null })).toBe(false);
	});

	it('does not treat a both-fields record as seasonal', () => {
		expect(isSeasonalFestival({ eventDate: '2027-05-22', season: 'Harvest season' })).toBe(false);
	});
});

/* -------------------------------------------------------------------------- */
/* Splitting dated and seasonal festivals                                     */
/* -------------------------------------------------------------------------- */

describe('splitFestivalsByDateKind', () => {
	const festivals = [
		festival('1', '2027-05-22', null),
		festival('2', null, 'Around March–April'),
		festival('3', '2027-08-14', null),
		festival('4', null, null),
		festival('5', '2027-06-01', 'Also in June')
	];

	it('separates exact-date and seasonal festivals', () => {
		const { datedFestivals, seasonalFestivals } = splitFestivalsByDateKind(festivals);

		expect(datedFestivals.map((item) => item.id)).toEqual(['1', '3']);
		expect(seasonalFestivals.map((item) => item.id)).toEqual(['2']);
	});

	it('drops records that carry both or neither field', () => {
		const { datedFestivals, seasonalFestivals } = splitFestivalsByDateKind(festivals);

		const invalidIds = new Set(['4', '5']);
		const shownIds = [...datedFestivals, ...seasonalFestivals].map((item) => item.id);

		expect(shownIds.some((id) => invalidIds.has(id))).toBe(false);
	});

	it('returns empty lists when no festivals are supplied', () => {
		const result = splitFestivalsByDateKind([]);

		expect(result.datedFestivals).toEqual([]);
		expect(result.seasonalFestivals).toEqual([]);
	});
});

/* -------------------------------------------------------------------------- */
/* No automatic annual recurrence                                            */
/* -------------------------------------------------------------------------- */

describe('no automatic annual recurrence', () => {
	it('does not move a dated festival to another year', () => {
		const original = formatEventDate('2027-05-22');

		// Navigating to the same month in a different year must not shift
		// the stored occurrence; the helper formats the stored value only.
		expect(formatEventDate('2027-05-22')).toBe(original);
		expect(formatEventDate('2028-05-22')).toBe('22 May 2028');
		expect(formatEventDate('2026-05-22')).toBe('22 May 2026');
	});

	it('does not invent a month for a seasonal festival', () => {
		const season = 'Around March–April; confirm the annual date with organisers';
		const label = formatFestivalDateLabel({ eventDate: null, season });

		// The stored description is the only source of seasonal timing;
		// no month is inferred or computed from it.
		expect(label).toBe(season);
	});

	it('keeps the stored date unchanged across view years', () => {
		const stored = '2027-05-22';

		for (const year of [2025, 2026, 2027, 2028, 2029]) {
			// Formatting is driven purely by the stored value; changing the
			// year a user is browsing must not rewrite the occurrence.
			const formatted = formatFestivalDateLabel({ eventDate: stored, season: null });

			expect(formatted).toBe('22 May 2027');
		}

		expect(parseEventDate(stored)?.getUTCFullYear()).toBe(2027);
	});
});

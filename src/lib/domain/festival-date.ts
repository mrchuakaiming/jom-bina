/**
 * Date and season helpers for festivals.
 *
 * A festival record carries exactly one of `event_date` (a date-only
 * Gregorian date) or `season` (a free-text seasonal description), matching
 * the database constraint `festivals_date_or_season_check`. These helpers
 * are the single authoritative application-level implementation of that
 * rule and of how the two values are labelled for display.
 *
 * Seasonal text is displayed exactly as stored: no Gregorian date is
 * invented for it, no lunar conversion is attempted, and dated festivals
 * are never automatically moved to another year.
 */

/** Shape of the raw festival date fields as stored in the database. */
export type FestivalDateFields = {
	eventDate: string | null;
	season: string | null;
};

/** Shape of the steward-submitted date/season part of a festival form. */
export type FestivalDateInput = {
	eventDate: string | null;
	season: string | null;
};

/**
 * Validates that exactly one of `eventDate` or `season` is supplied,
 * mirroring the database constraint `festivals_date_or_season_check`.
 *
 * @param fields - The raw `event_date`/`season` pair from a record or form.
 * @returns `true` when exactly one of the two fields carries a value.
 */
export function hasExactlyOneDateOrSeason(fields: FestivalDateFields): boolean {
	const hasDate = fields.eventDate !== null && fields.eventDate.trim().length > 0;
	const hasSeason = fields.season !== null && fields.season.trim().length > 0;

	return hasDate !== hasSeason;
}

/**
 * Parses `event_date` as a date-only calendar value.
 *
 * The value must already be a valid ISO date string; this helper exists
 * to keep every date-only parse in one authoritative place, so a change
 * to date handling cannot silently vary between the calendar, list, and
 * detail pages. Timestamps and other text are rejected so a
 * date-plus-time value is never silently truncated to a local date.
 *
 * @param eventDate - The stored date-only string, e.g. `2027-05-22`.
 * @returns The parsed date with time fixed at midnight UTC, or `null`
 *   when the value is missing or not a valid date-only string.
 */
export function parseEventDate(eventDate: string | null): Date | null {
	if (eventDate === null) {
		return null;
	}

	// \s* covers a single trailing newline, not a time component.
	const isoDatePattern = /^(\d{4})-(\d{2})-(\d{2})(?:\s*)?$/;
	const match = isoDatePattern.exec(eventDate);

	if (match === null) {
		return null;
	}

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const parsed = new Date(Date.UTC(year, month - 1, day));

	// Reject impossible month/day values such as 2027-05-32 or February 31
	// without adding a calendar library. The UTC round-trip preserves the
	// original numbers exactly, so comparison detects any overflow.
	return parsed.getUTCFullYear() === year &&
		parsed.getUTCMonth() === month - 1 &&
		parsed.getUTCDate() === day
		? parsed
		: null;
}

/**
 * Formats an exact festival date for display as an unambiguous, locale
 * independent English label, e.g. `22 May 2027`.
 *
 * Formatting uses UTC, so the printed day matches the stored date-only
 * value regardless of the server's or browser's timezone.
 *
 * @param eventDate - The stored date-only string, e.g. `2027-05-22`.
 * @returns The formatted date, e.g. `22 May 2027`, or `null` when the
 *   value is missing or invalid.
 */
export function formatEventDate(eventDate: string | null): string | null {
	const parsed = parseEventDate(eventDate);

	if (parsed === null) {
		return null;
	}

	// The components are extracted from the same UTC instant created by
	// parseEventDate, so this can never drift from the stored value.
	return `${parsed.getUTCDate()} ${MONTH_NAMES[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

/**
 * Formats a festival's date-or-season value for display.
 *
 * An exact date is formatted as an unambiguous label (e.g.
 * `22 May 2027`) with no seasonal wording. A seasonal festival returns
 * its stored description verbatim: the system must not invent a date,
 * convert a lunar period, or infer a month for it. A record that does
 * not carry exactly one of the two fields — including a record that
 * carries both — yields `null` so callers show a safe fallback instead
 * of guessing which value to trust.
 *
 * @param fields - The raw `event_date`/`season` pair from a festival record.
 * @returns The display label, or `null` when neither field is present
 *   or both are.
 */
export function formatFestivalDateLabel(fields: FestivalDateFields): string | null {
	// A record carrying both fields violates the database constraint; the
	// display must not silently pick one, so no label is produced.
	if (!hasExactlyOneDateOrSeason(fields)) {
		return null;
	}

	if (fields.eventDate !== null && fields.eventDate.trim().length > 0) {
		return formatEventDate(fields.eventDate);
	}

	const season = fields.season;

	if (season !== null && season.trim().length > 0) {
		// Seasonal text is shown exactly as supplied by the community, so
		// no truncation or normalisation is applied beyond trimming.
		return season.trim();
	}

	return null;
}

/**
 * Checks whether a festival is seasonal, i.e. carries a season value and
 * no exact date.
 *
 * @param fields - The raw `event_date`/`season` pair from a festival record.
 * @returns `true` when the festival has a season and no `event_date`.
 */
export function isSeasonalFestival(fields: FestivalDateFields): boolean {
	return (
		fields.eventDate === null &&
		fields.season !== null &&
		fields.season.trim().length > 0
	);
}

/**
 * Splits festivals into exact-date and seasonal entries.
 *
 * Seasonal entries are recognised by having a season value and no exact
 * date; they are never assigned to a calendar day. Invalid records that
 * carry both or neither field are placed in neither bucket so they are
 * dropped from display rather than shown under a fabricated date.
 *
 * @param festivals - Festival records to split.
 * @returns Dated and seasonal festival lists; the union is the subset of
 *   valid records.
 */
export function splitFestivalsByDateKind<T extends FestivalDateFields>(
	festivals: T[]
): { datedFestivals: T[]; seasonalFestivals: T[] } {
	const datedFestivals: T[] = [];
	const seasonalFestivals: T[] = [];

	for (const festival of festivals) {
		if (isSeasonalFestival(festival)) {
			seasonalFestivals.push(festival);
		} else if (
			festival.eventDate !== null &&
			festival.eventDate.trim().length > 0 &&
			festival.season === null
		) {
			datedFestivals.push(festival);
		}
	}

	return { datedFestivals, seasonalFestivals };
}

const MONTH_NAMES = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

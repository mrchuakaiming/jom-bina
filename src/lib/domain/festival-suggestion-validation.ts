/**
 * Server-side validation for ordinary-user festival suggestions.
 *
 * A signed-in `user` account may propose a new festival for a community or an
 * edit to an existing festival's text fields. Suggestions never touch the
 * published `festivals` table directly: they are stored as pending
 * submissions that a community steward reviews (task 4.7).
 *
 * Rules mirrored from the festival-calendar spec:
 * - A new-festival suggestion carries the proposed community, name,
 *   description, celebration explanation, and exactly one of an exact date or
 *   a seasonal description.
 * - An edit suggestion identifies an existing festival and changes at least
 *   one supported text field (name, date/season, description, or celebration
 *   explanation). The date-or-season pair, when both are left empty, keeps
 *   the festival's existing value; when one is supplied it replaces it.
 * - An optional note for the steward explains the suggestion's context.
 * - Community assignment and images are never suggested: the community of a
 *   new-festival suggestion is chosen once, and edit suggestions apply only
 *   to the target festival's own community.
 */
import { parseEventDate } from '#lib/domain/festival-date.js';
import { isFestivalUuid } from '#lib/domain/festival-validation.js';

/** Fields an ordinary user may propose for a new festival. */
export type NewFestivalSuggestionInput = {
	communityId: string;
	name: string;
	description: string;
	howItIsCelebrated: string;
	eventDate: string | null;
	season: string | null;
	note: string | null;
};

/** Fields an ordinary user may propose for an existing festival. */
export type FestivalEditSuggestionInput = {
	festivalId: string;
	name: string | null;
	description: string | null;
	howItIsCelebrated: string | null;
	eventDate: string | null;
	season: string | null;
	note: string | null;
};

/** Fields a festival currently stores, used for unchanged-field detection. */
export type SuggestionTargetFields = {
	name: string;
	description: string;
	howItIsCelebrated: string;
	eventDate: string | null;
	season: string | null;
};

/** A validation error tied to one submitted suggestion field. */
export class FestivalSuggestionValidationError extends Error {
	constructor(
		message: string,
		public readonly field:
			| 'communityId'
			| 'festivalId'
			| 'name'
			| 'description'
			| 'howItIsCelebrated'
			| 'eventDate'
			| 'season'
			| 'note'
			| 'noChanges'
	) {
		super(message);
		this.name = 'FestivalSuggestionValidationError';
	}
}

/** Maximum lengths shared with the steward festival form expectations. */
const NAME_MAXIMUM_LENGTH = 120;
const TEXT_MAXIMUM_LENGTH = 3000;
const SEASON_MAXIMUM_LENGTH = 200;
const NOTE_MAXIMUM_LENGTH = 1000;

/** Reads a FormData or plain-object field into an unknown value. */
function readField(value: unknown, field: string): unknown {
	if (typeof value !== 'object' || value === null) {
		return undefined;
	}

	// FormData fields are not object properties in every runtime, so they must
	// be read through .get(); plain objects read by property access. The
	// instanceof check can miss when a Request reparses the body with a
	// different FormData global, so the constructor name is also accepted.
	const maybeGet = (value as Record<string, unknown>).get;

	if (typeof maybeGet === 'function' && value instanceof FormData) {
		return (value as FormData).get(field);
	}

	if (
		typeof maybeGet === 'function' &&
		(value as Record<string, unknown>).constructor?.name === 'FormData'
	) {
		return (value as FormData).get(field);
	}

	return (value as Record<string, unknown>)[field];
}

/**
 * Reads an optional text field, returning null for an empty submission.
 *
 * @param rawValue - The raw form value.
 * @param field - The field name used in the validation error.
 * @param maximumLength - The maximum accepted character count.
 * @returns The trimmed value, or null when nothing was submitted.
 * @throws FestivalSuggestionValidationError when the value is not text or too long.
 */
function readOptionalText(
	rawValue: unknown,
	field: 'name' | 'description' | 'howItIsCelebrated' | 'eventDate' | 'season' | 'note',
	maximumLength: number
): string | null {
	if (rawValue === undefined || rawValue === null || rawValue === '') {
		return null;
	}

	if (typeof rawValue !== 'string') {
		throw new FestivalSuggestionValidationError('Enter a valid value.', field);
	}

	const normalizedValue = rawValue.trim();

	if (normalizedValue.length > maximumLength) {
		throw new FestivalSuggestionValidationError(
			`This field must be ${maximumLength} characters or fewer.`,
			field
		);
	}

	return normalizedValue.length === 0 ? null : normalizedValue;
}

/**
 * Reads a required, non-empty text field with a maximum length.
 *
 * @param rawValue - The raw form value.
 * @param field - The field name used in the validation error.
 * @param maximumLength - The maximum accepted character count.
 * @returns The trimmed value.
 * @throws FestivalSuggestionValidationError when the value is missing or too long.
 */
function readRequiredText(
	rawValue: unknown,
	field: 'name' | 'description' | 'howItIsCelebrated',
	maximumLength: number
): string {
	const optionalValue = readOptionalText(rawValue, field, maximumLength);

	if (optionalValue === null) {
		throw new FestivalSuggestionValidationError('This field is required.', field);
	}

	return optionalValue;
}

/**
 * Reads the proposed date-or-season pair for a new-festival suggestion.
 *
 * Exactly one of the two fields must carry a value, mirroring the database
 * constraint `festivals_date_or_season_check`; a supplied date must be a
 * valid date-only ISO string so the database never receives a silently
 * truncated timestamp.
 *
 * @param rawEventDate - The raw `eventDate` form value.
 * @param rawSeason - The raw `season` form value.
 * @returns The validated pair.
 * @throws FestivalSuggestionValidationError when both or neither field is
 *   supplied, or the date is invalid.
 */
function readRequiredDateOrSeason(
	rawEventDate: unknown,
	rawSeason: unknown
): { eventDate: string | null; season: string | null } {
	const eventDate = readOptionalText(rawEventDate, 'eventDate', 10);
	const season = readOptionalText(rawSeason, 'season', SEASON_MAXIMUM_LENGTH);

	if (eventDate !== null && season !== null) {
		throw new FestivalSuggestionValidationError(
			'Enter either an exact date or a season, not both.',
			'eventDate'
		);
	}

	if (eventDate === null && season === null) {
		throw new FestivalSuggestionValidationError(
			'Enter an exact date or a seasonal description.',
			'season'
		);
	}

	if (eventDate !== null) {
		// Reject timestamps and impossible dates so the value is never
		// silently truncated by the database.
		if (parseEventDate(eventDate) === null) {
			throw new FestivalSuggestionValidationError(
				'Enter a valid date in YYYY-MM-DD form.',
				'eventDate'
			);
		}

		return { eventDate, season: null };
	}

	return { eventDate: null, season };
}

/**
 * Reads the proposed date-or-season pair for an edit suggestion.
 *
 * Unlike a new-festival suggestion, both fields empty is allowed: it keeps
 * the festival's existing value. When one field is supplied, the pair
 * replaces the stored one, so both/neither-with-one-populated is invalid.
 *
 * @param rawEventDate - The raw `eventDate` form value.
 * @param rawSeason - The raw `season` form value.
 * @returns The validated pair, or null when neither field was changed.
 * @throws FestivalSuggestionValidationError when both fields are supplied or
 *   the date is invalid.
 */
function readOptionalDateOrSeason(
	rawEventDate: unknown,
	rawSeason: unknown
): { eventDate: string | null; season: string | null } | null {
	const eventDate = readOptionalText(rawEventDate, 'eventDate', 10);
	const season = readOptionalText(rawSeason, 'season', SEASON_MAXIMUM_LENGTH);

	if (eventDate !== null && season !== null) {
		throw new FestivalSuggestionValidationError(
			'Enter either an exact date or a season, not both.',
			'eventDate'
		);
	}

	if (eventDate === null && season === null) {
		return null;
	}

	if (eventDate !== null && parseEventDate(eventDate) === null) {
		throw new FestivalSuggestionValidationError(
			'Enter a valid date in YYYY-MM-DD form.',
			'eventDate'
		);
	}

	return { eventDate, season: season };
}

/**
 * Validates a new-festival suggestion submitted by an ordinary user.
 *
 * @param value - Untrusted form data.
 * @returns Validated proposal values, including the proposed community.
 * @throws FestivalSuggestionValidationError when a required value, the
 *   date-or-season pair, or a length limit is invalid.
 */
export function validateNewFestivalSuggestion(
	value: unknown
): NewFestivalSuggestionInput {
	const communityId = readField(value, 'communityId');

	if (typeof communityId !== 'string' || !isFestivalUuid(communityId)) {
		throw new FestivalSuggestionValidationError('Choose a community.', 'communityId');
	}

	const { eventDate, season } = readRequiredDateOrSeason(
		readField(value, 'eventDate'),
		readField(value, 'season')
	);

	return {
		communityId,
		name: readRequiredText(readField(value, 'name'), 'name', NAME_MAXIMUM_LENGTH),
		description: readRequiredText(
			readField(value, 'description'),
			'description',
			TEXT_MAXIMUM_LENGTH
		),
		howItIsCelebrated: readRequiredText(
			readField(value, 'howItIsCelebrated'),
			'howItIsCelebrated',
			TEXT_MAXIMUM_LENGTH
		),
		eventDate,
		season,
		note: readOptionalText(readField(value, 'note'), 'note', NOTE_MAXIMUM_LENGTH)
	};
}

/**
 * Validates an edit suggestion for an existing festival.
 *
 * At least one supported field must differ from the festival's stored values,
 * so an empty form can never create a reviewable no-op suggestion.
 *
 * @param value - Untrusted form data.
 * @param targetFields - The festival's current stored values.
 * @returns Validated proposal values for the target festival.
 * @throws FestivalSuggestionValidationError when the target ID is invalid, a
 *   length limit is exceeded, or no field is changed.
 */
export function validateFestivalEditSuggestion(
	value: unknown,
	targetFields: SuggestionTargetFields
): FestivalEditSuggestionInput {
	const festivalId = readField(value, 'festivalId');

	if (typeof festivalId !== 'string' || !isFestivalUuid(festivalId)) {
		throw new FestivalSuggestionValidationError(
			'This festival suggestion request is invalid.',
			'festivalId'
		);
	}

	const name = readOptionalText(readField(value, 'name'), 'name', NAME_MAXIMUM_LENGTH);
	const description = readOptionalText(
		readField(value, 'description'),
		'description',
		TEXT_MAXIMUM_LENGTH
	);
	const howItIsCelebrated = readOptionalText(
		readField(value, 'howItIsCelebrated'),
		'howItIsCelebrated',
		TEXT_MAXIMUM_LENGTH
	);
	const dateOrSeason = readOptionalDateOrSeason(
		readField(value, 'eventDate'),
		readField(value, 'season')
	);
	const note = readOptionalText(readField(value, 'note'), 'note', NOTE_MAXIMUM_LENGTH);

	// A proposal is only meaningful when at least one supported field differs
	// from the stored festival values.
	const isNameChanged = name !== null && name !== targetFields.name;
	const isDescriptionChanged =
		description !== null && description !== targetFields.description;
	const isCelebrationChanged =
		howItIsCelebrated !== null && howItIsCelebrated !== targetFields.howItIsCelebrated;
	const isDateOrSeasonChanged =
		dateOrSeason !== null &&
		(dateOrSeason.eventDate !== targetFields.eventDate ||
			dateOrSeason.season !== targetFields.season);

	if (!isNameChanged && !isDescriptionChanged && !isCelebrationChanged && !isDateOrSeasonChanged) {
		throw new FestivalSuggestionValidationError(
			'Change at least one field before submitting the suggestion.',
			'noChanges'
		);
	}

	return {
		festivalId,
		name: isNameChanged ? name : null,
		description: isDescriptionChanged ? description : null,
		howItIsCelebrated: isCelebrationChanged ? howItIsCelebrated : null,
		eventDate: isDateOrSeasonChanged ? dateOrSeason?.eventDate ?? null : null,
		season: isDateOrSeasonChanged ? dateOrSeason?.season ?? null : null,
		note
	};
}

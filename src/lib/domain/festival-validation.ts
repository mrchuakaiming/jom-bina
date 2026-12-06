/**
 * Server-side validation for steward festival management forms.
 *
 * A festival record carries exactly one of `event_date` (a date-only
 * Gregorian date) or `season` (a free-text seasonal description), matching
 * the database constraint `festivals_date_or_season_check`. This module is
 * the single authoritative application-level implementation of that rule for
 * steward submissions, reusing the date helpers in `festival-date.ts` so the
 * calendar, detail page, and steward forms cannot disagree about what a
 * valid date or season is.
 *
 * The trusted community scope comes from the authenticated steward profile
 * and is attached here; a browser-supplied community ID is never used as
 * authorization.
 */import { parseEventDate } from '#lib/domain/festival-date.js';
/** Fields a steward may submit when creating or editing a festival. */
export type FestivalInput = {
  name: string;
  description: string;
  howItIsCelebrated: string;
  eventDate: string | null;
  season: string | null;
  imagePath: string | null;
};

/** A validation error tied to one submitted festival field. */
export class FestivalValidationError extends Error {
  constructor(
    message: string,
    public readonly field: keyof FestivalInput | 'communityId' | 'festivalId'
  ) {
    super(message);
    this.name = 'FestivalValidationError';
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Maximum lengths matching the text expectations of the festival form. */
const NAME_MAXIMUM_LENGTH = 120;
const DESCRIPTION_MAXIMUM_LENGTH = 3000;

/**
 * Checks whether a string is a UUID accepted for festival and community IDs.
 *
 * @param value - The identifier to check.
 * @returns `true` when the value is a UUID-shaped string.
 */
export function isFestivalUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/**
 * Validates festival form data and attaches the trusted community scope.
 *
 * Exactly one of `eventDate` or `season` must be supplied: both populated or
 * both empty is rejected with a field-level error, mirroring the database
 * constraint `festivals_date_or_season_check`. A supplied `eventDate` must be
 * a valid date-only ISO string; `parseEventDate` rejects timestamps and
 * impossible dates such as February 31 so the database never receives a
 * silently truncated value. Image paths must be inside the steward's
 * community folder in the configured public-images bucket.
 *
 * @param value - Untrusted form or request data. A `FormData` instance is
 *   read field by field; a plain object is read by property.
 * @param communityId - Community ID from the authenticated steward profile.
 * @returns Validated festival values with the trusted community ID.
 * @throws FestivalValidationError when a required value, the date-or-season
 *   pair, or an image path is invalid.
 */
export function validateFestivalInput(
  value: unknown,
  communityId: string
): FestivalInput & { communityId: string } {
  if (!isFestivalUuid(communityId)) {
    throw new FestivalValidationError('The linked community is invalid.', 'communityId');
  }

  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new FestivalValidationError('Enter valid festival details.', 'name');
  }

  // FormData fields are not object properties in every runtime, so they must
  // be read through .get(); plain objects read by property access. The
  // instanceof check can miss when a Request reparses the body with a
  // different FormData global, so a callable .get() plus the constructor
  // name is treated as FormData.
  const isFormDataLike =
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>).get === 'function' &&
    (value instanceof FormData ||
      (value as Record<string, unknown>).constructor?.name === 'FormData');

  const input: Record<string, unknown> = isFormDataLike
    ? {
        name: (value as FormData).get('name'),
        description: (value as FormData).get('description'),
        howItIsCelebrated: (value as FormData).get('howItIsCelebrated'),
        eventDate: (value as FormData).get('eventDate'),
        season: (value as FormData).get('season'),
        imagePath: (value as FormData).get('imagePath')
      }
    : (value as Record<string, unknown>);

  const name = readRequiredText(input.name, 'name', NAME_MAXIMUM_LENGTH);
  const description = readRequiredText(input.description, 'description', DESCRIPTION_MAXIMUM_LENGTH);
  const howItIsCelebrated = readRequiredText(
    input.howItIsCelebrated,
    'howItIsCelebrated',
    DESCRIPTION_MAXIMUM_LENGTH
  );
  const { eventDate, season } = readDateOrSeason(input.eventDate, input.season);
  const imagePath = readImagePath(input.imagePath, communityId);

  return {
    name,
    description,
    howItIsCelebrated,
    eventDate,
    season,
    imagePath,
    communityId
  };
}

/**
 * Validates and normalises the date-or-season pair from a festival form.
 *
 * @param eventDateValue - The raw `eventDate` form value.
 * @param seasonValue - The raw `season` form value.
 * @returns The validated pair: exactly one of date or season carries a value.
 * @throws FestivalValidationError when both or neither field is supplied, or
 *   when the date is not a valid date-only ISO string.
 */
function readDateOrSeason(
  eventDateValue: unknown,
  seasonValue: unknown
): { eventDate: string | null; season: string | null } {
  const rawEventDate = readOptionalText(eventDateValue);
  const rawSeason = readOptionalText(seasonValue);

  // Exactly one of the two fields must carry a value; both or neither is
  // rejected before any database write is attempted.
  if (rawEventDate !== null && rawSeason !== null) {
    throw new FestivalValidationError(
      'Enter either an exact date or a season, not both.',
      'eventDate'
    );
  }

  if (rawEventDate === null && rawSeason === null) {
    throw new FestivalValidationError(
      'Enter an exact date or a seasonal description.',
      'season'
    );
  }

  if (rawEventDate !== null) {
    // Reject timestamps and impossible dates so a date-plus-time value is
    // never silently truncated to a date by the database.
    if (parseEventDate(rawEventDate) === null) {
      throw new FestivalValidationError(
        'Enter a valid date in YYYY-MM-DD form.',
        'eventDate'
      );
    }

    return { eventDate: rawEventDate, season: null };
  }

  return { eventDate: null, season: rawSeason };
}

/**
 * Reads a required, non-empty text field with a maximum length.
 *
 * @param value - The raw form value.
 * @param field - The field name used in the validation error.
 * @param maximumLength - The maximum accepted character count.
 * @returns The trimmed value.
 * @throws FestivalValidationError when the value is missing or too long.
 */
function readRequiredText(
  value: unknown,
  field: keyof FestivalInput,
  maximumLength: number
): string {
  if (typeof value !== 'string') {
    throw new FestivalValidationError('This field is required.', field);
  }

  const normalizedValue = value.trim();

  if (normalizedValue.length === 0) {
    throw new FestivalValidationError('This field is required.', field);
  }

  if (normalizedValue.length > maximumLength) {
    throw new FestivalValidationError(
      `This field must be ${maximumLength} characters or fewer.`,
      field
    );
  }

  return normalizedValue;
}

/**
 * Reads an optional text field, returning null for an empty submission.
 *
 * @param value - The raw form value.
 * @returns The trimmed value, or null when nothing was submitted.
 * @throws FestivalValidationError when the value is not a string.
 */
function readOptionalText(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    throw new FestivalValidationError('Enter a valid value.', 'season');
  }

  const normalizedValue = value.trim();

  return normalizedValue.length === 0 ? null : normalizedValue;
}

/**
 * Reads the retained image path submitted when editing without a new file.
 *
 * The path must start with the steward's community folder segment, matching
 * the Storage policies that scope every public image to its community.
 *
 * @param value - The raw `imagePath` form value.
 * @param communityId - Community ID from the authenticated steward profile.
 * @returns The validated image path, or null when no image is retained.
 * @throws FestivalValidationError when the path is outside the community folder.
 */
function readImagePath(value: unknown, communityId: string): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    throw new FestivalValidationError('Choose a valid festival image.', 'imagePath');
  }

  const normalizedPath = value.trim();
  const pathSegments = normalizedPath.split('/');

  if (
    normalizedPath.length > 500 ||
    pathSegments.length < 2 ||
    pathSegments[0] !== communityId ||
    pathSegments.some((segment) => segment.length === 0 || segment === '.' || segment === '..') ||
    normalizedPath.includes('\\')
  ) {
    throw new FestivalValidationError(
      'Choose an image stored in this community folder.',
      'imagePath'
    );
  }

  return normalizedPath;
}

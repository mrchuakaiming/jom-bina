/**
 * Tests for steward festival form validation.
 */
import { describe, expect, it } from 'vitest';

import {
	FestivalValidationError,
	isFestivalUuid,
	validateFestivalInput
} from '../../src/lib/domain/festival-validation';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

function createValidFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

	formData.set('name', 'Semai Community Arts Gathering (demo)');
	formData.set('description', 'A community-led arts gathering.');
	formData.set('howItIsCelebrated', 'The community decides the shared programme.');
	formData.set('eventDate', '2027-05-22');
	formData.set('imagePath', '');

	for (const [key, value] of Object.entries(overrides)) {
		formData.set(key, value);
	}

	return formData;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('isFestivalUuid', () => {
	it('accepts a UUID-shaped identifier', () => {
		expect(isFestivalUuid('30000000-0000-4000-8000-000000000002')).toBe(true);
	});

	it('rejects a non-UUID identifier', () => {
		expect(isFestivalUuid('not-a-uuid')).toBe(false);
	});
});

describe('validateFestivalInput', () => {
	it('accepts an exact-date submission and attaches the trusted community ID', () => {
		const input = validateFestivalInput(createValidFormData(), COMMUNITY_ID);

		expect(input).toEqual({
			name: 'Semai Community Arts Gathering (demo)',
			description: 'A community-led arts gathering.',
			howItIsCelebrated: 'The community decides the shared programme.',
			eventDate: '2027-05-22',
			season: null,
			imagePath: null,
			communityId: COMMUNITY_ID
		});
	});

	it('accepts a seasonal submission without inventing a date', () => {
		const input = validateFestivalInput(
			createValidFormData({
				eventDate: '',
				season: 'Around March–April; confirm the annual date with organisers'
			}),
			COMMUNITY_ID
		);

		expect(input.eventDate).toBeNull();
		expect(input.season).toBe('Around March–April; confirm the annual date with organisers');
	});

	it('accepts a retained image path inside the steward community folder', () => {
		const input = validateFestivalInput(
			createValidFormData({ imagePath: `${COMMUNITY_ID}/gathering.jpg` }),
			COMMUNITY_ID
		);

		expect(input.imagePath).toBe(`${COMMUNITY_ID}/gathering.jpg`);
	});

	it('rejects an image path from another community folder', () => {
		expect(() =>
			validateFestivalInput(
				createValidFormData({
					imagePath: '10000000-0000-4000-8000-000000000002/gathering.jpg'
				}),
				COMMUNITY_ID
			)
		).toThrow(FestivalValidationError);
	});

	it('rejects a submission with both an exact date and a season', () => {
		expect(() =>
			validateFestivalInput(
				createValidFormData({ season: 'Around March–April' }),
				COMMUNITY_ID
			)
		).toThrow(FestivalValidationError);
	});

	it('rejects a submission with neither an exact date nor a season', () => {
		expect(() =>
			validateFestivalInput(createValidFormData({ eventDate: '' }), COMMUNITY_ID)
		).toThrow(FestivalValidationError);
	});

	it('rejects an invalid date-only value such as February 31', () => {
		expect(() =>
			validateFestivalInput(createValidFormData({ eventDate: '2027-02-31' }), COMMUNITY_ID)
		).toThrow(FestivalValidationError);
	});

	it('rejects a date-plus-time value instead of truncating it', () => {
		expect(() =>
			validateFestivalInput(
				createValidFormData({ eventDate: '2027-05-22T10:00:00Z' }),
				COMMUNITY_ID
			)
		).toThrow(FestivalValidationError);
	});

	it('rejects a missing required text field', () => {
		expect(() =>
			validateFestivalInput(createValidFormData({ name: '   ' }), COMMUNITY_ID)
		).toThrow(FestivalValidationError);
	});

	it('rejects an overlong name', () => {
		expect(() =>
			validateFestivalInput(createValidFormData({ name: 'a'.repeat(121) }), COMMUNITY_ID)
		).toThrow(FestivalValidationError);
	});

	it('rejects a non-object submission', () => {
		expect(() => validateFestivalInput(null, COMMUNITY_ID)).toThrow(FestivalValidationError);
	});

	it('rejects an untrusted malformed community ID', () => {
		expect(() => validateFestivalInput(createValidFormData(), 'not-a-uuid')).toThrow(
			FestivalValidationError
		);
	});

	it('accepts a plain object input with the same field names', () => {
		const input = validateFestivalInput(
			{
				name: 'Hari Moyang (sample listing)',
				description: 'A spiritually significant season.',
				howItIsCelebrated: 'The format is determined by the community.',
				eventDate: null,
				season: 'Around March–April',
				imagePath: null
			},
			COMMUNITY_ID
		);

		expect(input.season).toBe('Around March–April');
		expect(input.eventDate).toBeNull();
	});
});

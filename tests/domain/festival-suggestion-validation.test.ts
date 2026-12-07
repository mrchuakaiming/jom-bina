/**
 * Tests for ordinary-user festival suggestion validation.
 */
import { describe, expect, it } from 'vitest';

import {
	FestivalSuggestionValidationError,
	validateFestivalEditSuggestion,
	validateNewFestivalSuggestion
} from '../../src/lib/domain/festival-suggestion-validation';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';
const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';

const targetFields = {
	name: 'Semai Community Arts Gathering (demo)',
	description: 'A community-led arts gathering.',
	howItIsCelebrated: 'The community decides the shared programme.',
	eventDate: '2027-05-22',
	season: null
};

function createNewSuggestionFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

	formData.set('communityId', COMMUNITY_ID);
	formData.set('name', 'River Blessing');
	formData.set('description', 'A blessing ceremony at the river.');
	formData.set('howItIsCelebrated', 'Offerings are prepared by families.');
	formData.set('eventDate', '2027-06-12');
	formData.set('season', '');
	formData.set('note', '');

	for (const [key, value] of Object.entries(overrides)) {
		formData.set(key, value);
	}

	return formData;
}

function createEditSuggestionFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

	formData.set('festivalId', FESTIVAL_ID);
	formData.set('name', '');
	formData.set('description', '');
	formData.set('howItIsCelebrated', '');
	formData.set('eventDate', '');
	formData.set('season', '');
	formData.set('note', '');

	for (const [key, value] of Object.entries(overrides)) {
		formData.set(key, value);
	}

	return formData;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('validateNewFestivalSuggestion', () => {
	it('accepts an exact-date proposal with the chosen community', () => {
		const input = validateNewFestivalSuggestion(createNewSuggestionFormData());

		expect(input).toEqual({
			communityId: COMMUNITY_ID,
			name: 'River Blessing',
			description: 'A blessing ceremony at the river.',
			howItIsCelebrated: 'Offerings are prepared by families.',
			eventDate: '2027-06-12',
			season: null,
			note: null
		});
	});

	it('accepts a seasonal proposal without inventing a date', () => {
		const input = validateNewFestivalSuggestion(
			createNewSuggestionFormData({
				eventDate: '',
				season: 'After the rice harvest'
			})
		);

		expect(input.eventDate).toBeNull();
		expect(input.season).toBe('After the rice harvest');
	});

	it('accepts an optional note for the steward', () => {
		const input = validateNewFestivalSuggestion(
			createNewSuggestionFormData({ note: 'Shared by a community elder.' })
		);

		expect(input.note).toBe('Shared by a community elder.');
	});

	it('rejects a submission with both date and season', () => {
		expect(() =>
			validateNewFestivalSuggestion(
				createNewSuggestionFormData({ season: 'Around June; confirm with organisers' })
			)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects a submission with neither date nor season', () => {
		expect(() =>
			validateNewFestivalSuggestion(createNewSuggestionFormData({ eventDate: '' }))
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects an invalid exact date', () => {
		expect(() =>
			validateNewFestivalSuggestion(createNewSuggestionFormData({ eventDate: '2027-02-31' }))
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects a timestamp instead of a date-only value', () => {
		expect(() =>
			validateNewFestivalSuggestion(
				createNewSuggestionFormData({ eventDate: '2027-06-12T10:00:00Z' })
			)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects a missing community selection', () => {
		expect(() =>
			validateNewFestivalSuggestion(createNewSuggestionFormData({ communityId: '' }))
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects a missing required text field', () => {
		expect(() =>
			validateNewFestivalSuggestion(createNewSuggestionFormData({ description: '' }))
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects an over-long name', () => {
		expect(() =>
			validateNewFestivalSuggestion(
				createNewSuggestionFormData({ name: 'a'.repeat(121) })
			)
		).toThrow(FestivalSuggestionValidationError);
	});
});

describe('validateFestivalEditSuggestion', () => {
	it('accepts a single-field name change and nulls unchanged fields', () => {
		const input = validateFestivalEditSuggestion(
			createEditSuggestionFormData({ name: 'River Blessing Ceremony' }),
			targetFields
		);

		expect(input).toEqual({
			festivalId: FESTIVAL_ID,
			name: 'River Blessing Ceremony',
			description: null,
			howItIsCelebrated: null,
			eventDate: null,
			season: null,
			note: null
		});
	});

	it('accepts a date-to-season change as a pair', () => {
		const input = validateFestivalEditSuggestion(
			createEditSuggestionFormData({ eventDate: '', season: 'Around May; confirm with elders' }),
			targetFields
		);

		expect(input.eventDate).toBeNull();
		expect(input.season).toBe('Around May; confirm with elders');
	});

	it('treats an unchanged name submission as no change', () => {
		expect(() =>
			validateFestivalEditSuggestion(
				createEditSuggestionFormData({ name: targetFields.name }),
				targetFields
			)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects an edit suggestion where no field is changed', () => {
		expect(() =>
			validateFestivalEditSuggestion(createEditSuggestionFormData(), targetFields)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects a proposal with both date and season', () => {
		expect(() =>
			validateFestivalEditSuggestion(
				createEditSuggestionFormData({
					eventDate: '2027-07-01',
					season: 'Around July'
				}),
				targetFields
			)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects an invalid proposed date', () => {
		expect(() =>
			validateFestivalEditSuggestion(
				createEditSuggestionFormData({ eventDate: '2027-13-01' }),
				targetFields
			)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects a missing festival ID', () => {
		expect(() =>
			validateFestivalEditSuggestion(
				createEditSuggestionFormData({ festivalId: '', name: 'New name' }),
				targetFields
			)
		).toThrow(FestivalSuggestionValidationError);
	});

	it('rejects an over-long description', () => {
		expect(() =>
			validateFestivalEditSuggestion(
				createEditSuggestionFormData({ description: 'a'.repeat(3001) }),
				targetFields
			)
		).toThrow(FestivalSuggestionValidationError);
	});
});

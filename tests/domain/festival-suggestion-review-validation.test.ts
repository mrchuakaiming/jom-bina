/**
 * Tests for the steward festival suggestion review validation.
 */
import { describe, expect, it } from 'vitest';

import {
	FestivalSuggestionReviewValidationError,
	validateFestivalSuggestionReview
} from '../../src/lib/domain/festival-suggestion-review-validation';

const SUGGESTION_ID = '40000000-0000-4000-8000-000000000001';

describe('validateFestivalSuggestionReview', () => {
	it('accepts an approve decision for a well-formed suggestion ID', () => {
		expect(validateFestivalSuggestionReview({
			suggestionId: SUGGESTION_ID,
			decision: 'approve'
		})).toEqual({ suggestionId: SUGGESTION_ID, decision: 'approve' });
	});

	it('accepts a reject decision for a well-formed suggestion ID', () => {
		expect(validateFestivalSuggestionReview({
			suggestionId: SUGGESTION_ID,
			decision: 'reject'
		})).toEqual({ suggestionId: SUGGESTION_ID, decision: 'reject' });
	});

	it('rejects a malformed suggestion ID', () => {
		expect(() =>
			validateFestivalSuggestionReview({ suggestionId: 'not-a-uuid', decision: 'approve' })
		).toThrow(FestivalSuggestionReviewValidationError);
	});

	it('rejects a missing suggestion ID', () => {
		expect(() =>
			validateFestivalSuggestionReview({ suggestionId: null, decision: 'approve' })
		).toThrow(FestivalSuggestionReviewValidationError);
	});

	it('rejects an unknown decision', () => {
		expect(() =>
			validateFestivalSuggestionReview({ suggestionId: SUGGESTION_ID, decision: 'delete' })
		).toThrow(FestivalSuggestionReviewValidationError);
	});

	it('rejects a missing decision', () => {
		expect(() =>
			validateFestivalSuggestionReview({ suggestionId: SUGGESTION_ID, decision: null })
		).toThrow(FestivalSuggestionReviewValidationError);
	});

	it('rejects non-object input', () => {
		expect(() => validateFestivalSuggestionReview('approve')).toThrow(
			FestivalSuggestionReviewValidationError
		);
	});
});

/**
 * Server-side validation for a steward's festival suggestion review decision.
 *
 * Task 4.7 review inputs are untrusted form data: a UUID-shaped suggestion
 * ID and one of two allowed decisions. This module is the single
 * authoritative application-level check; the database function
 * `public.review_festival_suggestion` re-checks steward scope, pending
 * status, and community ownership, so a validated decision can never
 * bypass the review rules.
 */
import { isFestivalUuid } from '#lib/domain/festival-validation.js';

/** The two review decisions a steward may make on a pending suggestion. */
export type FestivalSuggestionDecision = 'approve' | 'reject';

/** A validated review request for one pending suggestion. */
export type FestivalSuggestionReviewInput = {
	suggestionId: string;
	decision: FestivalSuggestionDecision;
};

/** A validation error for a steward review submission. */
export class FestivalSuggestionReviewValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'FestivalSuggestionReviewValidationError';
	}
}

/**
 * Validates the steward review form data.
 *
 * @param value - Untrusted form data with `suggestionId` and `decision`.
 * @returns The validated review request.
 * @throws FestivalSuggestionReviewValidationError when the suggestion ID is
 *   malformed or the decision is not approve or reject.
 */
export function validateFestivalSuggestionReview(value: unknown): FestivalSuggestionReviewInput {
	if (typeof value !== 'object' || value === null) {
		throw new FestivalSuggestionReviewValidationError('This review request is invalid.');
	}

	const submission = value as Record<string, unknown>;
	const suggestionId = submission['suggestionId'];

	if (typeof suggestionId !== 'string' || !isFestivalUuid(suggestionId)) {
		throw new FestivalSuggestionReviewValidationError('This festival suggestion is invalid.');
	}

	const decision = submission['decision'];

	if (decision !== 'approve' && decision !== 'reject') {
		throw new FestivalSuggestionReviewValidationError(
			'Choose whether to approve or reject this suggestion.'
		);
	}

	return { suggestionId, decision };
}

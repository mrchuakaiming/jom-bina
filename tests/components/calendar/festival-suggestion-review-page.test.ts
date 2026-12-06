/**
 * Tests for the steward festival suggestion review queue page component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import SuggestionReviewPage from '../../../src/routes/steward/festivals/suggestions/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const newSuggestion = {
	id: '40000000-0000-4000-8000-000000000001',
	suggestionType: 'new_festival' as const,
	submitterEmail: null,
	communityName: 'Semai',
	targetFestivalId: null,
	targetFestivalName: null,
	proposedName: 'River Blessing',
	proposedDescription: 'A blessing ceremony at the river.',
	proposedHowItIsCelebrated: 'Offerings are prepared by families.',
	proposedEventDate: '2027-06-12',
	proposedSeason: null,
	note: 'Shared by a community elder.',
	dateOrSeasonLabel: '12 June 2027'
};

const editSuggestion = {
	id: '40000000-0000-4000-8000-000000000002',
	suggestionType: 'edit' as const,
	submitterEmail: null,
	communityName: 'Semai',
	targetFestivalId: '30000000-0000-4000-8000-000000000002',
	targetFestivalName: 'River Blessing',
	proposedName: 'River Blessing Ceremony',
	proposedDescription: 'A blessing ceremony at the river.',
	proposedHowItIsCelebrated: 'Offerings are prepared by families.',
	proposedEventDate: null,
	proposedSeason: 'Around June; confirm the annual date with organisers',
	note: null,
	dateOrSeasonLabel: 'Around June; confirm the annual date with organisers'
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Steward festival suggestion review page', () => {
	it('renders the queue with proposed values and review controls', () => {
		render(SuggestionReviewPage, {
			props: {
				data: { suggestions: [newSuggestion, editSuggestion], isJustReviewed: false },
				form: null
			}
		});

		expect(
			screen.getByRole('heading', { level: 1, name: 'Review festival suggestions' })
		).toBeTruthy();

		expect(screen.getByRole('heading', { level: 2, name: 'River Blessing' })).toBeTruthy();
		expect(
			screen.getByRole('heading', { level: 2, name: 'River Blessing Ceremony' })
		).toBeTruthy();

		expect(
			screen
				.getAllByText((_, element) =>
					element?.textContent?.includes('New festival suggestion') ?? false
				)
				.length
		).toBeGreaterThan(0);
		expect(screen.getByText('12 June 2027')).toBeTruthy();
		expect(screen.getByText('Submitter\'s note')).toBeTruthy();
		expect(screen.getByText('Shared by a community elder.')).toBeTruthy();

		// Each suggestion offers one approve and one reject control.
		expect(
			screen.getAllByRole('button', { name: 'Approve' }).length
		).toBe(2);
		expect(screen.getAllByRole('button', { name: 'Reject' }).length).toBe(2);
	});

	it('labels an edit suggestion and links to its target festival', () => {
		render(SuggestionReviewPage, {
			props: {
				data: { suggestions: [editSuggestion], isJustReviewed: false },
				form: null
			}
		});

		const targetLink = screen.getByRole('link', { name: 'River Blessing' });

		expect(targetLink.getAttribute('href')).toBe(
			`/calendar/${editSuggestion.targetFestivalId}`
		);
		expect(
			screen
				.getAllByText((_, element) =>
					element?.textContent?.includes('Edit suggestion for') ?? false
				)
				.length
		).toBeGreaterThan(0);
		expect(
			screen.getByText('Around June; confirm the annual date with organisers')
		).toBeTruthy();
	});

	it('shows unchanged fields of a partial edit suggestion as keeping the current value', () => {
		render(SuggestionReviewPage, {
			props: {
				data: {
					suggestions: [
						{
							...editSuggestion,
							proposedDescription: null,
							proposedHowItIsCelebrated: null
						}
					],
					isJustReviewed: false
				},
				form: null
			}
		});

		expect(
			screen.getByText('Unchanged — keeps the current description')
		).toBeTruthy();
		expect(
			screen.getByText('Unchanged — keeps the current celebration text')
		).toBeTruthy();
	});

	it('submits a decision for the displayed suggestion ID', () => {
		render(SuggestionReviewPage, {
			props: {
				data: { suggestions: [newSuggestion], isJustReviewed: false },
				form: null
			}
		});

		const approveForm = screen
			.getByRole('button', { name: 'Approve' })
			.closest('form') as HTMLFormElement;
		const rejectForm = screen
			.getByRole('button', { name: 'Reject' })
			.closest('form') as HTMLFormElement;

		expect(approveForm.querySelector('input[name="suggestionId"]')?.getAttribute('value')).toBe(
			newSuggestion.id
		);
		expect(approveForm.querySelector('input[name="decision"]')?.getAttribute('value')).toBe(
			'approve'
		);
		expect(rejectForm.querySelector('input[name="decision"]')?.getAttribute('value')).toBe(
			'reject'
		);
	});

	it('shows the review confirmation after a redirect with the query flag', () => {
		render(SuggestionReviewPage, {
			props: {
				data: { suggestions: [], isJustReviewed: true },
				form: null
			}
		});

		expect(
			screen.getByText(
				'Your review has been recorded and the calendar reflects your decision.'
			)
		).toBeTruthy();
	});

	it('shows a failed review message from the action result', () => {
		render(SuggestionReviewPage, {
			props: {
				data: { suggestions: [newSuggestion], isJustReviewed: false },
				form: { message: 'We could not record this review. Please try again.' }
			}
		});

		expect(
			screen.getByText('We could not record this review. Please try again.')
		).toBeTruthy();
		expect(
			screen
				.getAllByText((_, element) => element?.getAttribute('role') === 'alert')
				.length
		).toBeGreaterThan(0);
	});

	it('shows an empty state when no suggestions are pending', () => {
		render(SuggestionReviewPage, {
			props: {
				data: { suggestions: [], isJustReviewed: false },
				form: null
			}
		});

		expect(
			screen.getByText('There are no festival suggestions waiting for your review.')
		).toBeTruthy();
		expect(
			screen.queryByRole('list', { name: 'Pending festival suggestions' })
		).toBeNull();
	});
});

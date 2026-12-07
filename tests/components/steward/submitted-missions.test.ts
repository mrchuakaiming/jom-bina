/**
 * Component tests for the steward submitted missions page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import SubmittedMissionsPage from '../../../src/routes/steward/missions/submitted/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const MISSION_TYPES = [
	{ value: 'place visit', label: 'Place Visit' },
	{ value: 'dance', label: 'Dance' },
];

function createMission(overrides: Record<string, unknown> = {}) {
	return {
		id: 'mission-1',
		title: 'Learn a dance',
		description: 'Learn about the dance.',
		completionCriteria: 'Perform the steps with a steward.',
		missionType: 'dance',
		stampLabel: 'Dance Learner',
		status: 'pending',
		reviewComment: null,
		createdAt: '2026-12-07T09:00:00.000Z',
		suggestion: null,
		...overrides,
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('/steward/missions/submitted page', () => {
	it('offers suggestion forms for a mission without a suggestion', () => {
		render(SubmittedMissionsPage, {
			data: { missions: [createMission()], missionTypes: MISSION_TYPES },
			form: null,
		});

		expect(screen.getByRole('button', { name: 'Suggest deletion' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Suggest edit' })).toBeTruthy();
		expect(screen.getByText('Suggest a change')).toBeTruthy();
	});

	it('shows a pending edit suggestion with its proposed content instead of forms', () => {
		render(SubmittedMissionsPage, {
			data: {
				missions: [
					createMission({
						suggestion: {
							kind: 'edit',
							status: 'pending',
							title: 'Learn the Zapin dance',
							missionType: 'dance',
							description: 'Learn about the dance.',
							completionCriteria: 'Perform the steps with a steward.',
							stampLabel: 'Dance Learner',
							reviewComment: null,
						},
					}),
				],
				missionTypes: MISSION_TYPES,
			},
			form: null,
		});

		expect(screen.getByText('Suggestion waiting for admin review — suggested edit')).toBeTruthy();
		expect(screen.getByText('Learn the Zapin dance')).toBeTruthy();
		expect(screen.queryByRole('button', { name: 'Suggest edit' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Suggest deletion' })).toBeNull();
	});

	it('shows a rejected suggestion with the admin reason', () => {
		render(SubmittedMissionsPage, {
			data: {
				missions: [
					createMission({
						suggestion: {
							kind: 'delete',
							status: 'rejected',
							title: null,
							missionType: null,
							description: null,
							completionCriteria: null,
							stampLabel: null,
							reviewComment: 'The mission is still popular with visitors.',
						},
					}),
				],
				missionTypes: MISSION_TYPES,
			},
			form: null,
		});

		expect(screen.getByText('Suggestion rejected — suggested deletion')).toBeTruthy();
		expect(
			screen.getByText(/The mission is still popular with visitors/)
		).toBeTruthy();
	});

	it('pre-fills the edit suggestion form with the mission values', () => {
		render(SubmittedMissionsPage, {
			data: { missions: [createMission()], missionTypes: MISSION_TYPES },
			form: null,
		});

		const titleInput = screen.getByRole('textbox', { name: 'Title' });
		expect((titleInput as HTMLInputElement).value).toBe('Learn a dance');
	});

	it('shows the action feedback message', () => {
		render(SubmittedMissionsPage, {
			data: { missions: [], missionTypes: MISSION_TYPES },
			form: { ok: true, message: 'Edit suggestion submitted for admin review.' },
		});

		expect(screen.getByRole('status')).toBeTruthy();
		expect(screen.getByText('Edit suggestion submitted for admin review.')).toBeTruthy();
	});

	it('shows the empty state when no missions exist', () => {
		render(SubmittedMissionsPage, {
			data: { missions: [], missionTypes: MISSION_TYPES },
			form: null,
		});

		expect(screen.getByText('You have not submitted any missions yet.')).toBeTruthy();
	});
});

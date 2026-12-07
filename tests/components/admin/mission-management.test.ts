/**
 * Component tests for the admin mission management page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import MissionsPage from '../../../src/routes/admin/missions/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const MISSION_TYPES = [
	{ value: 'place visit', label: 'Place Visit' },
	{ value: 'dance', label: 'Dance' },
];

function createMission(overrides: Record<string, string> = {}) {
	return {
		id: 'mission-1',
		title: 'Visit a heritage site',
		missionType: 'place visit',
		description: 'Learn about local heritage.',
		completionCriteria: 'Visit with a steward.',
		stampLabel: 'Heritage Explorer',
		communityName: 'Temuan',
		status: 'pending',
		...overrides,
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('/admin/missions page', () => {
	it('lists a pending mission with review controls and the edit form', () => {
		render(MissionsPage, {
			data: { missions: [createMission()], missionTypes: MISSION_TYPES },
			form: null,
		});

		expect(screen.getByRole('heading', { name: 'Visit a heritage site' })).toBeTruthy();
		expect(screen.getByText('Temuan')).toBeTruthy();
		expect(screen.getByText('Pending review')).toBeTruthy();
		expect(screen.getByText('Learn about local heritage.')).toBeTruthy();
		expect(screen.getByText('Visit with a steward.')).toBeTruthy();
		expect(screen.getByText('Heritage Explorer')).toBeTruthy();

		expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Delete mission' })).toBeTruthy();
	});

	it('shows missions in every verification status, not only pending', () => {
		render(MissionsPage, {
			data: {
				missions: [
					createMission({ id: 'mission-2', title: 'Learn a dance', status: 'approved' }),
					createMission({ id: 'mission-3', title: 'Try a dish', status: 'rejected' }),
				],
				missionTypes: MISSION_TYPES,
			},
			form: null,
		});

		expect(screen.getByText('Approved')).toBeTruthy();
		expect(screen.getByText('Rejected')).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Learn a dance' })).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Try a dish' })).toBeTruthy();
	});

	it('offers no review controls for an already reviewed mission', () => {
		render(MissionsPage, {
			data: {
				missions: [createMission({ id: 'mission-2', status: 'approved' })],
				missionTypes: MISSION_TYPES,
			},
			form: null,
		});

		expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
		expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Delete mission' })).toBeTruthy();
	});

	it('pre-fills the edit form with the mission values', () => {
		render(MissionsPage, {
			data: { missions: [createMission()], missionTypes: MISSION_TYPES },
			form: null,
		});

		const titleInput = screen.getByRole('textbox', { name: 'Title' });
		expect((titleInput as HTMLInputElement).value).toBe('Visit a heritage site');

		const missionTypeSelect = screen.getByRole('combobox', { name: 'Mission type' });
		expect((missionTypeSelect as HTMLSelectElement).value).toBe('place visit');

		const stampLabelInput = screen.getByRole('textbox', { name: 'Stamp label' });
		expect((stampLabelInput as HTMLInputElement).value).toBe('Heritage Explorer');
	});

	it('shows the success message returned by an action', () => {
		render(MissionsPage, {
			data: { missions: [], missionTypes: MISSION_TYPES },
			form: { ok: true, message: 'Mission deleted.' },
		});

		expect(screen.getByRole('status')).toBeTruthy();
		expect(screen.getByText('Mission deleted.')).toBeTruthy();
	});

	it('shows the empty state when no missions exist', () => {
		render(MissionsPage, {
			data: { missions: [], missionTypes: MISSION_TYPES },
			form: null,
		});

		expect(screen.getByText('No missions have been submitted yet.')).toBeTruthy();
	});

	it('shows the suggestion queue empty state when no suggestions are pending', () => {
		render(MissionsPage, {
			data: { missions: [createMission()], missionTypes: MISSION_TYPES },
			form: null,
		});

		expect(screen.getByText('No mission suggestions are waiting for review.')).toBeTruthy();
	});

	it('lists a pending edit suggestion with the proposed content and review controls', () => {
		render(MissionsPage, {
			data: {
				missions: [
					createMission({
						id: 'mission-suggestion',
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

		expect(screen.getByText('Suggested edit')).toBeTruthy();
		expect(screen.getByText('Learn the Zapin dance')).toBeTruthy();
		expect(screen.getByText('Perform the steps with a steward.')).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Approve edit' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Reject suggestion' })).toBeTruthy();
	});

	it('lists a pending deletion suggestion without proposed content fields', () => {
		render(MissionsPage, {
			data: {
				missions: [
					createMission({
						id: 'mission-deletion',
						status: 'approved',
						suggestion: {
							kind: 'delete',
							status: 'pending',
							title: null,
							missionType: null,
							description: null,
							completionCriteria: null,
							stampLabel: null,
							reviewComment: null,
						},
					}),
				],
				missionTypes: MISSION_TYPES,
			},
			form: null,
		});

		expect(screen.getByText('Suggested deletion')).toBeTruthy();
		expect(
			screen.getByText(
				'The steward suggests removing this mission together with its progress records and stamps.'
			)
		).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Approve deletion' })).toBeTruthy();
		expect(screen.queryByText('Suggested title')).toBeNull();
	});

	it('shows no suggestion review controls when no suggestion is pending', () => {
		render(MissionsPage, {
			data: {
				missions: [
					createMission({
						id: 'mission-decided',
						suggestion: {
							kind: 'edit',
							status: 'rejected',
							title: 'Learn the Zapin dance',
							missionType: 'dance',
							description: 'Learn about the dance.',
							completionCriteria: 'Perform the steps with a steward.',
							stampLabel: 'Dance Learner',
							reviewComment: 'The criteria are unclear.',
						},
					}),
				],
				missionTypes: MISSION_TYPES,
			},
			form: null,
		});

		expect(screen.queryByRole('button', { name: 'Approve edit' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Reject suggestion' })).toBeNull();
	});
});

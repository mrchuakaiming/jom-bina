/**
 * Component tests for dashboard-level admin controls on the drives listing.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import ListingPage from '../../../src/routes/activities/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createDrive(overrides: Partial<Record<string, unknown>> = {}) {
	return {
		id: 'drive-1',
		title: 'Approved drive',
		organizer: 'NGO',
		summary: 'Summary',
		goal: 'Goal',
		impactExplanation: 'Impact',
		joiningInstructions: 'Instructions',
		eventDate: '2027-06-12',
		location: 'Perak',
		status: 'approved',
		communityId: 'community-a',
		organisationId: 'org-a',
		organisationName: 'NGO',
		communityName: 'Semai',
		...overrides
	};
}

function createData(
	profile: { role: string; organisationId: string | null } | null,
	overrides: Partial<Record<string, unknown>> = {}
) {
	return {
		drives: [] as unknown[],
		ownSubmissions: [] as unknown[],
		participationCounts: {} as Record<string, number>,
		hasError: false,
		profile,
		...overrides
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('dashboard admin controls', () => {
	it('shows a confirmation-backed delete button on every listed drive for admins', () => {
		render(
			ListingPage,
			{
				data: createData({ role: 'admin', organisationId: null }, {
					drives: [createDrive(), createDrive({ id: 'drive-5', title: 'Second drive' })]
				}),
				form: null
			}
		);

		const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
		expect(deleteButtons).toHaveLength(2);

		const actions = deleteButtons.map((button) => button.closest('form')?.getAttribute('action'));
		expect(actions).toContain('?/delete&id=drive-1');
		expect(actions).toContain('?/delete&id=drive-5');
	});

	it('hides the delete button and counts from regular users', () => {
		render(
			ListingPage,
			{
				data: createData({ role: 'user', organisationId: null }, { drives: [createDrive()] }),
				form: null
			}
		);

		expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
		expect(screen.queryByText(/Participants:/)).toBeNull();
	});

	it('hides the delete button and counts from NGO accounts', () => {
		render(
			ListingPage,
			{
				data: createData({ role: 'ngo', organisationId: 'org-a' }, { drives: [createDrive()] }),
				form: null
			}
		);

		expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
		expect(screen.queryByText(/Participants:/)).toBeNull();
	});

	it('shows participant counts on the published list for admins', () => {
		render(
			ListingPage,
			{
				data: createData({ role: 'admin', organisationId: null }, {
					drives: [createDrive()],
					participationCounts: { 'drive-1': 4 }
				}),
				form: null
			}
		);

		expect(screen.getByText('Participants: 4')).toBeTruthy();
	});

	it('shows success feedback after deletion and renders the remaining drives', () => {
		render(
			ListingPage,
			{
				data: createData({ role: 'admin', organisationId: null }, {
					drives: [createDrive({ id: 'drive-6', title: 'Remaining drive' })]
				}),
				form: { deleteSuccess: 'Donation drive deleted.' }
			}
		);

		expect(screen.getByText('Donation drive deleted.')).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Remaining drive' })).toBeTruthy();
	});

	it('shows the failure message and keeps the drive listed when deletion fails', () => {
		render(
			ListingPage,
			{
				data: createData({ role: 'admin', organisationId: null }, { drives: [createDrive()] }),
				form: { deleteError: 'We could not delete the donation drive. Please try again.' }
			}
		);

		expect(screen.getByText('We could not delete the donation drive. Please try again.')).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Approved drive' })).toBeTruthy();
	});
});

/**
 * Component tests for participation counts and the admin delete control.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import ListingPage from '../../../src/routes/activities/+page.svelte';
import VerifyPage from '../../../src/routes/activities/verify/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const approvedDrive = {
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
	communityName: 'Semai'
};

const pendingDrive = { ...approvedDrive, id: 'drive-2', status: 'pending' };

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('participation counts in the NGO management section', () => {
	it('shows the participant count for each own submission, including zero', () => {
		render(ListingPage, {
			data: {
				drives: [],
				ownSubmissions: [
					pendingDrive,
					{ ...pendingDrive, id: 'drive-3', title: 'Rejected drive', status: 'rejected' }
				],
				participationCounts: { 'drive-2': 5 },
				hasError: false,
				profile: { role: 'ngo', organisationId: 'org-a' }
			}
		});

		expect(screen.getByText('Participants: 5')).toBeTruthy();
		expect(screen.getByText('Participants: 0')).toBeTruthy();
	});

	it('does not show counts to regular users', () => {
		render(ListingPage, {
			data: {
				drives: [approvedDrive],
				ownSubmissions: [],
				participationCounts: {},
				hasError: false,
				profile: { role: 'user', organisationId: null }
			}
		});

		expect(screen.queryByText(/Participants:/)).toBeNull();
	});
});

describe('admin delete control', () => {
	function createVerifyData(pending: unknown[], rejected: unknown[]) {
		return { pendingDrives: pending, rejectedDrives: rejected, hasError: false };
	}

	it('shows a confirmation-backed delete button for pending drives', () => {
		render(VerifyPage, { data: createVerifyData([pendingDrive], []), form: null });

		const deleteButton = screen.getByRole('button', { name: 'Delete' });
		expect(deleteButton).toBeTruthy();
		const deleteForm = deleteButton.closest('form');
		expect(deleteForm?.getAttribute('action')).toBe('?/delete&id=drive-2');
	});

	it('shows a delete button for rejected drives too', () => {
		const rejectedDrive = { ...pendingDrive, id: 'drive-4', status: 'rejected' };
		render(VerifyPage, { data: createVerifyData([], [rejectedDrive]), form: null });

		const deleteForm = screen
			.getByRole('button', { name: 'Delete' })
			.closest('form');
		expect(deleteForm?.getAttribute('action')).toBe('?/delete&id=drive-4');
	});

	it('shows a success message after deletion', () => {
		render(
			VerifyPage,
			{
				data: createVerifyData([], []),
				form: { actionSuccess: 'Donation drive deleted.' }
			}
		);

		expect(screen.getByText('Donation drive deleted.')).toBeTruthy();
	});

	it('shows the failure message and keeps the listing when deletion fails', () => {
		render(
			VerifyPage,
			{
				data: createVerifyData([pendingDrive], []),
				form: { error: 'We could not delete the donation drive. Please try again.' }
			}
		);

		expect(screen.getByText('We could not delete the donation drive. Please try again.')).toBeTruthy();
		// The failed drive stays listed.
		expect(screen.getByRole('heading', { name: pendingDrive.title })).toBeTruthy();
	});
});

/**
 * Component tests for the admin donation drive verification page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import VerifyPage from '../../../src/routes/activities/verify/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createPendingDrive() {
	return {
		id: 'drive-9',
		title: 'Pending language resources drive',
		organizer: 'Jom Bina Demo NGO',
		summary: 'A pending submission.',
		goal: 'Prepare learning materials.',
		impactExplanation: 'Supports language contributors.',
		joiningInstructions: 'Contact the NGO organiser.',
		eventDate: '2027-09-11',
		location: 'Selangor',
		organisationName: 'Jom Bina Demo NGO',
		communityName: 'Temuan'
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('/activities/verify page', () => {
	it('lists a pending drive with its details and approve/reject controls', () => {
		render(VerifyPage, {
			data: { pendingDrives: [createPendingDrive()], rejectedDrives: [], hasError: false },
			form: null
		});

		expect(screen.getByRole('heading', { name: 'Pending language resources drive' })).toBeTruthy();
		expect(screen.getByText(/Organised by Jom Bina Demo NGO/)).toBeTruthy();
		expect(screen.getByText(/Community: Temuan/)).toBeTruthy();
		expect(screen.getByText('Prepare learning materials.')).toBeTruthy();

		expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy();
	});

	it('lists rejected submissions in their own section without verification controls', () => {
		render(VerifyPage, {
			data: {
				pendingDrives: [],
				rejectedDrives: [
					{
						...createPendingDrive(),
						id: 'drive-10',
						title: 'Rejected nursery drive'
					}
				],
				hasError: false
			},
			form: null
		});

		expect(
			screen.getByRole('heading', { name: 'Rejected submissions' })
		).toBeTruthy();
		expect(screen.getByText('Rejected nursery drive')).toBeTruthy();
		expect(
			screen.getByText(/Rejected drives stay unpublished and are shown here for record only/)
		).toBeTruthy();
		expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
	});

	it('shows the empty state when no drives are pending or rejected', () => {
		render(VerifyPage, {
			data: { pendingDrives: [], rejectedDrives: [], hasError: false },
			form: null
		});

		expect(
			screen.getByText('There are no donation drives waiting for verification.')
		).toBeTruthy();
		expect(screen.getByText('There are no rejected donation drives.')).toBeTruthy();
	});

	it('shows a load error state', () => {
		render(VerifyPage, {
			data: { pendingDrives: [], rejectedDrives: [], hasError: true },
			form: null
		});

		expect(screen.getByText(/We could not load the pending donation drives/)).toBeTruthy();
	});

	it('shows success feedback after an approval', () => {
		render(
			VerifyPage,
			{
				data: { pendingDrives: [], rejectedDrives: [], hasError: false },
				form: { actionSuccess: 'Donation drive approved and published.' }
			}
		);

		expect(screen.getByText('Donation drive approved and published.')).toBeTruthy();
	});
});

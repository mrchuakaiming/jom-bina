/**
 * Component tests for the shared donation drive create/edit form.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

import DriveForm from '../../../src/lib/components/drives/DriveForm.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITIES = [
	{ id: '10000000-0000-4000-8000-000000000001', name: 'Mah Meri' },
	{ id: '10000000-0000-4000-8000-000000000002', name: 'Semai' }
];

function renderDriveForm() {
	return render(DriveForm, {
		props: {
			heading: 'New donation drive',
			communities: COMMUNITIES,
			submitLabel: 'Submit for verification',
			formAction: '?/create'
		}
	});
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('DriveForm', () => {
	it('renders labelled fields and an enabled submit button', () => {
		renderDriveForm();

		expect(screen.getByRole('heading', { name: 'New donation drive' })).toBeTruthy();
		expect(screen.getByLabelText('Community')).toBeTruthy();
		expect(screen.getByLabelText('Title')).toBeTruthy();
		expect(screen.getByLabelText('Summary')).toBeTruthy();
		expect(screen.getByLabelText('Donation goal')).toBeTruthy();
		expect(screen.getByLabelText('Impact explanation')).toBeTruthy();
		expect(screen.getByLabelText('Joining instructions')).toBeTruthy();

		const submit = screen.getByRole('button', { name: 'Submit for verification' });
		expect((submit as HTMLButtonElement).disabled).toBe(false);
	});

	it('disables the submit button after the first submission so a double-click cannot resubmit', async () => {
		renderDriveForm();
		const user = userEvent.setup();

		// The required fields must pass constraint validation before jsdom
		// fires the submit event at all.
		await user.selectOptions(screen.getByLabelText('Community'), COMMUNITIES[0].id);
		await user.type(screen.getByLabelText('Title'), 'Community Nursery Support Drive');
		await user.type(screen.getByLabelText('Summary'), 'A sample summary.');
		await user.type(screen.getByLabelText('Donation goal'), 'Provide nursery supplies.');
		await user.type(screen.getByLabelText('Impact explanation'), 'Supports community education.');
		await user.type(screen.getByLabelText('Joining instructions'), 'Contact the organiser.');
		await user.type(screen.getByLabelText('Event date (optional)'), '2027-06-12');

		await user.click(screen.getByRole('button', { name: 'Submit for verification' }));

		const submit = screen.getByRole('button', { name: 'Submitting…' }) as HTMLButtonElement;
		expect(submit.disabled).toBe(true);
		expect(submit.getAttribute('aria-busy')).toBe('true');

		// A second click on the disabled button does nothing further.
		await user.click(submit);
		expect(submit.disabled).toBe(true);
	});
});

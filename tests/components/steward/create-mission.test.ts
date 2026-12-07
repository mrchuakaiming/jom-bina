/**
 * Component tests for the steward mission creation page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

import CreateMissionPage from '../../../src/routes/steward/missions/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const MISSION_TYPES = [
	{ value: 'place visit', label: 'Place Visit' },
	{ value: 'dance', label: 'Dance' }
];

function renderCreateMissionPage() {
	return render(CreateMissionPage, {
		props: {
			form: null,
			data: { missionTypes: MISSION_TYPES }
		}
	});
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* ---------------------------------------------------------------------- */

describe('/steward/missions create page', () => {
	it('renders labelled fields and an enabled submit button', () => {
		renderCreateMissionPage();

		expect(screen.getByRole('heading', { name: 'Create a mission' })).toBeTruthy();
		expect(screen.getByLabelText('Title')).toBeTruthy();
		expect(screen.getByLabelText('Mission type')).toBeTruthy();
		expect(screen.getByLabelText('Description')).toBeTruthy();
		expect(screen.getByLabelText('Completion criteria')).toBeTruthy();
		expect(screen.getByLabelText('Stamp label')).toBeTruthy();

		const submit = screen.getByRole('button', { name: 'Submit mission for review' });
		expect((submit as HTMLButtonElement).disabled).toBe(false);
	});

	it('disables the submit button after the first submission so a double-click cannot resubmit', async () => {
		renderCreateMissionPage();
		const user = userEvent.setup();

		// The required fields must pass constraint validation before jsdom
		// fires the submit event at all.
		await user.type(screen.getByLabelText('Title'), 'Learn a dance');
		await user.selectOptions(screen.getByLabelText('Mission type'), 'dance');
		await user.type(screen.getByLabelText('Description'), 'Learn about the dance.');
		await user.type(screen.getByLabelText('Completion criteria'), 'Perform the steps.');
		await user.type(screen.getByLabelText('Stamp label'), 'Dance Learner');

		await user.click(screen.getByRole('button', { name: 'Submit mission for review' }));

		const submit = screen.getByRole('button', { name: 'Submitting…' }) as HTMLButtonElement;
		expect(submit.disabled).toBe(true);
		expect(submit.getAttribute('aria-busy')).toBe('true');

		// A second click on the disabled button does nothing further.
		await user.click(submit);
		expect(submit.disabled).toBe(true);
	});
});

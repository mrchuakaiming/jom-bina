/**
 * Component tests for the festival suggestion form.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

import SuggestionForm from '../../../src/lib/features/festival-calendar/components/SuggestionForm.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITIES = [
	{ id: '10000000-0000-4000-8000-000000000001', name: 'Mah Meri' },
	{ id: '10000000-0000-4000-8000-000000000002', name: 'Semai' }
];

function renderNewFestivalForm() {
	return render(SuggestionForm, {
		props: {
			title: 'Suggest a new festival',
			actionName: 'new',
			communities: COMMUNITIES,
			form: null
		}
	});
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('SuggestionForm', () => {
	it('renders the new-festival form with its submit button enabled', () => {
		renderNewFestivalForm();

		const submit = screen.getByRole('button', { name: 'Submit suggestion' });
		expect((submit as HTMLButtonElement).disabled).toBe(false);
	});

	it('disables the submit button after the first submission so a double-click cannot resubmit', async () => {
		renderNewFestivalForm();
		const user = userEvent.setup();

		// The form's required fields must pass constraint validation before
		// jsdom fires the submit event at all.
		await user.selectOptions(screen.getByLabelText('Community'), COMMUNITIES[0].id);
		await user.type(screen.getByLabelText('Festival name'), 'River Blessing Ceremony');
		await user.type(screen.getByLabelText('Description'), 'A proposed description.');
		await user.type(screen.getByLabelText('How it is celebrated'), 'With offerings.');

		await user.click(screen.getByRole('button', { name: 'Submit suggestion' }));

		const submit = screen.getByRole('button', { name: 'Submitting…' }) as HTMLButtonElement;
		expect(submit.disabled).toBe(true);
		expect(submit.getAttribute('aria-busy')).toBe('true');

		// A second click on the disabled button does nothing further.
		await user.click(submit);
		expect(submit.disabled).toBe(true);
	});
});

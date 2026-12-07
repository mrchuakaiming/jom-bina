/**
 * Component tests for the steward product form.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

import ProductForm from '../../../src/lib/features/marketplace/components/ProductForm.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function renderCreateForm() {
	return render(ProductForm, {
		props: {
			title: 'Add a product',
			actionName: 'create',
			submitLabel: 'Submit product'
		}
	});
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* ---------------------------------------------------------------------- */

describe('ProductForm', () => {
	it('renders labelled fields and an enabled submit button', () => {
		renderCreateForm();

		expect(screen.getByRole('heading', { name: 'Add a product' })).toBeTruthy();
		expect(screen.getByLabelText('Product name')).toBeTruthy();
		expect(screen.getByLabelText('Description')).toBeTruthy();
		expect(screen.getByLabelText('Community story')).toBeTruthy();
		expect(screen.getByLabelText('Category')).toBeTruthy();
		expect(screen.getByLabelText('Price label')).toBeTruthy();
		expect(screen.getByLabelText('Product image (optional)')).toBeTruthy();

		const submit = screen.getByRole('button', { name: 'Submit product' });
		expect((submit as HTMLButtonElement).disabled).toBe(false);
	});

	it('disables the submit button after the first submission so a double-click cannot resubmit', async () => {
		renderCreateForm();
		const user = userEvent.setup();

		// The required fields must pass constraint validation before jsdom
		// fires the submit event at all. The category select defaults to its
		// first option, so it needs no interaction.
		await user.type(screen.getByLabelText('Product name'), 'Woven basket');
		await user.type(screen.getByLabelText('Description'), 'A handwoven basket.');
		await user.type(screen.getByLabelText('Community story'), 'Made by the community.');
		await user.type(screen.getByLabelText('Price label'), 'RM 30');

		await user.click(screen.getByRole('button', { name: 'Submit product' }));

		const submit = screen.getByRole('button', { name: 'Submitting…' }) as HTMLButtonElement;
		expect(submit.disabled).toBe(true);
		expect(submit.getAttribute('aria-busy')).toBe('true');

		// A second click on the disabled button does nothing further.
		await user.click(submit);
		expect(submit.disabled).toBe(true);
	});
});

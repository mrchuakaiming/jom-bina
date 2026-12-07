/**
 * Tests for the shared steward festival form component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import FestivalForm from '../../../src/lib/features/festival-calendar/components/FestivalForm.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const createInitialValues = (overrides: Record<string, unknown> = {}) => ({
	name: 'Semai Community Arts Gathering (demo)',
	description: 'A community-led arts gathering.',
	howItIsCelebrated: 'The community decides the shared programme.',
	eventDate: '2027-05-22' as string | null,
	season: null as string | null,
	imagePath: null as string | null,
	...overrides
});

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('FestivalForm', () => {
	it('renders labelled fields for every steward-editable festival value', () => {
		render(FestivalForm, {
			props: { title: 'Add a festival', actionName: 'create', submitLabel: 'Publish festival' }
		});

		expect(screen.getByRole('heading', { level: 1, name: 'Add a festival' })).toBeTruthy();
		expect(screen.getByLabelText('Festival name')).toBeTruthy();
		expect(screen.getByLabelText('Exact date')).toBeTruthy();
		expect(screen.getByLabelText('Season')).toBeTruthy();
		expect(screen.getByLabelText('Description')).toBeTruthy();
		expect(screen.getByLabelText('How it is celebrated')).toBeTruthy();
		expect(screen.getByLabelText('Festival image (optional)')).toBeTruthy();
		expect(
			screen.getByRole('button', { name: 'Publish festival' })
		).toBeTruthy();
	});

	it('explains that exactly one of date or season is required', () => {
		render(FestivalForm, {
			props: { title: 'Add a festival', actionName: 'create', submitLabel: 'Publish festival' }
		});

		expect(
			screen.getByText('Enter either an exact date or a seasonal description — exactly one of the two.')
		).toBeTruthy();
	});

	it('shows the image requirements for the optional upload', () => {
		render(FestivalForm, {
			props: { title: 'Add a festival', actionName: 'create', submitLabel: 'Publish festival' }
		});

		expect(
			screen.getByText("JPEG, PNG, or WebP up to 5 MiB. The image is stored in your community's folder.")
		).toBeTruthy();
	});

	it('shows existing values and a remove-image control when editing', () => {
		render(FestivalForm, {
			props: {
				title: 'Edit festival',
				actionName: 'edit',
				festivalId: '30000000-0000-4000-8000-000000000002',
				initialValues: createInitialValues({ imagePath: 'community/gathering.jpg' }),
				submitLabel: 'Save changes'
			}
		});

		const nameInput = screen.getByLabelText('Festival name') as HTMLInputElement;
		expect(nameInput.value).toBe('Semai Community Arts Gathering (demo)');

		const dateInput = screen.getByLabelText('Exact date') as HTMLInputElement;
		expect(dateInput.value).toBe('2027-05-22');

		expect(screen.getByLabelText('Remove the current image')).toBeTruthy();
	});

	it('does not show a remove-image control when the festival has no image', () => {
		render(FestivalForm, {
			props: {
				title: 'Edit festival',
				actionName: 'edit',
				festivalId: '30000000-0000-4000-8000-000000000002',
				initialValues: createInitialValues(),
				submitLabel: 'Save changes'
			}
		});

		expect(screen.queryByLabelText('Remove the current image')).toBeNull();
	});

	it('renders a seasonal festival without a date value in the edit form', () => {
		render(FestivalForm, {
			props: {
				title: 'Edit festival',
				actionName: 'edit',
				festivalId: '30000000-0000-4000-8000-000000000001',
				initialValues: createInitialValues({
					eventDate: null,
					season: 'Around March–April; confirm the annual date with organisers'
				}),
				submitLabel: 'Save changes'
			}
		});

		const dateInput = screen.getByLabelText('Exact date') as HTMLInputElement;
		expect(dateInput.value).toBe('');

		const seasonInput = screen.getByLabelText('Season') as HTMLInputElement;
		expect(seasonInput.value).toBe('Around March–April; confirm the annual date with organisers');
	});

	it('displays a field-level validation error from the server action', () => {
		render(FestivalForm, {
			props: {
				title: 'Add a festival',
				actionName: 'create',
				form: {
					message: undefined,
					errors: [{ field: 'season', message: 'Enter an exact date or a seasonal description.' }],
					values: { name: 'New festival' }
				},
				submitLabel: 'Publish festival'
			}
		});

		expect(
			screen.getByText('Enter an exact date or a seasonal description.')
		).toBeTruthy();
	});

	it('displays a general save error returned by the server action', () => {
		render(FestivalForm, {
			props: {
				title: 'Add a festival',
				actionName: 'create',
				form: { message: 'Unable to save this festival. Please try again.', errors: [] },
				submitLabel: 'Publish festival'
			}
		});

		expect(screen.getByRole('alert')).toBeTruthy();
	});

	it('disables the submit button after the first submission so a double-click cannot resubmit', async () => {
		render(FestivalForm, {
			props: { title: 'Add a festival', actionName: 'create', submitLabel: 'Publish festival' }
		});
		const user = userEvent.setup();

		// The required fields must pass constraint validation before jsdom
		// fires the submit event at all.
		await user.type(screen.getByLabelText('Festival name'), 'River Blessing Ceremony');
		await user.type(screen.getByLabelText('Exact date'), '2027-05-22');
		await user.type(screen.getByLabelText('Description'), 'A proposed description.');
		await user.type(screen.getByLabelText('How it is celebrated'), 'With offerings.');

		await user.click(screen.getByRole('button', { name: 'Publish festival' }));

		const submit = screen.getByRole('button', { name: 'Submitting…' }) as HTMLButtonElement;
		expect(submit.disabled).toBe(true);
		expect(submit.getAttribute('aria-busy')).toBe('true');

		// A second click on the disabled button does nothing further.
		await user.click(submit);
		expect(submit.disabled).toBe(true);
	});
});

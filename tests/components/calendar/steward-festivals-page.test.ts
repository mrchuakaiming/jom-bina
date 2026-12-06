/**
 * Tests for the steward festival management list page component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import StewardFestivalsPage from '../../../src/routes/steward/festivals/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const festivals = [
	{
		id: '30000000-0000-4000-8000-000000000002',
		name: 'Semai Community Arts Gathering (demo)',
		dateOrSeasonLabel: '22 May 2027',
		hasImage: false
	},
	{
		id: '30000000-0000-4000-8000-000000000001',
		name: 'Hari Moyang (sample listing)',
		dateOrSeasonLabel: 'Around March–April; confirm the annual date with organisers',
		hasImage: true
	}
];

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Steward festivals page', () => {
	it('renders the steward festival list with labels and edit links', () => {
		render(StewardFestivalsPage, {
			props: {
				data: { festivals, isJustCreated: false, isJustSaved: false }
			}
		});

		expect(
			screen.getByRole('heading', { level: 1, name: "Your community's festivals" })
		).toBeTruthy();

		for (const festival of festivals) {
			expect(screen.getByRole('heading', { level: 2, name: festival.name })).toBeTruthy();
			// The label sits in a paragraph that also carries the image note, so
			// the text is matched by content rather than exact node text.
			expect(
				screen
					.getAllByText((_, element) =>
						element?.textContent?.includes(festival.dateOrSeasonLabel as string) ?? false
					)
					.length
			).toBeGreaterThan(0);
		}

		expect(screen.getAllByRole('link', { name: 'Edit' }).length).toBe(festivals.length);
		expect(
			screen
				.getAllByText((_, element) =>
					element?.textContent?.includes('Has an image') ?? false
				)
				.length
		).toBeGreaterThan(0);
	});

	it('shows the creation confirmation after a redirect with the query flag', () => {
		render(StewardFestivalsPage, {
			props: { data: { festivals, isJustCreated: true, isJustSaved: false } }
		});

		expect(
			screen.getByText('Your festival has been added and is now visible in the community calendar.')
		).toBeTruthy();
	});

	it('shows the save confirmation after an edit redirect', () => {
		render(StewardFestivalsPage, {
			props: { data: { festivals, isJustCreated: false, isJustSaved: true } }
		});

		expect(
			screen.getByText(
				'Your changes have been saved and are visible in the community calendar immediately.'
			)
		).toBeTruthy();
	});

	it('shows an empty state when the community has no festivals', () => {
		render(StewardFestivalsPage, {
			props: { data: { festivals: [], isJustCreated: false, isJustSaved: false } }
		});

		expect(
			screen.getByText(
				'Your community has no festivals yet. Choose "Add a festival" to create the first one.'
			)
		).toBeTruthy();
		expect(screen.queryByRole('list', { name: 'Your community festivals' })).toBeNull();
	});

	it('links to the new-festival page', () => {
		render(StewardFestivalsPage, {
			props: { data: { festivals, isJustCreated: false, isJustSaved: false } }
		});

		expect(screen.getByRole('link', { name: 'Add a festival' })).toBeTruthy();
	});
});

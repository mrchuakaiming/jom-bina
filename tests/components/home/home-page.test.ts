/**
 * Component tests for the home page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import HomePage from '../../../src/routes/+page.svelte';

afterEach(cleanup);

describe('home page', () => {
	it('renders the hero with the title and lead text', () => {
		render(HomePage);

		expect(
			screen.getByRole('heading', { name: 'Discover Indigenous cultures in Malaysia' })
		).toBeTruthy();
		expect(
			screen.getByText(/community-led space to learn about Indigenous communities/)
		).toBeTruthy();
	});

	it('renders a feature card for each main area of the app', () => {
		render(HomePage);

		for (const label of ['Festival calendar', 'Learning passport', 'Marketplace', 'Donation drives']) {
			expect(screen.getByRole('heading', { name: label })).toBeTruthy();
		}
	});

	it('keeps the demo-only marketplace notice visible', () => {
		render(HomePage);

		expect(screen.getByText(/Demo only — no payments/)).toBeTruthy();
		expect(screen.getByText(/No money is collected here/)).toBeTruthy();
	});
});

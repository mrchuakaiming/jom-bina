/**
 * Tests for the marketplace listing page component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import MarketplacePage from '../../../src/routes/marketplace/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const seededProducts = [
	{
		id: '40000000-0000-4000-8000-000000000001',
		name: 'Traditional Wooden Mask',
		priceLabel: 'Demo only — not for sale',
		category: 'Traditional Art',
		communityName: 'Mah Meri',
		imageUrl: null
	},
	{
		id: '40000000-0000-4000-8000-000000000002',
		name: 'Handwoven Traditional Mat',
		priceLabel: 'Demo only — not for sale',
		category: 'Home Decor',
		communityName: 'Semai',
		imageUrl: null
	}
];

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Marketplace page', () => {
	it('renders seeded products with name, price label, category, and community', () => {
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		expect(screen.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeTruthy();

		for (const product of seededProducts) {
			expect(screen.getAllByText(product.name).length).toBeGreaterThan(0);
			expect(screen.getAllByText(product.priceLabel).length).toBeGreaterThan(0);
			expect(screen.getAllByText(product.category).length).toBeGreaterThan(0);
			expect(screen.getAllByText(product.communityName).length).toBeGreaterThan(0);
		}
	});

	it('identifies the marketplace as a demo', () => {
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		expect(
			screen.getByText(
				'This marketplace is a demo. Nothing here is for sale and no payments are taken.'
			)
		).toBeTruthy();
	});

	it('shows an empty state when no products are available', () => {
		render(MarketplacePage, { props: { data: { products: [] } } });

		expect(
			screen.getByText('No products are available in the marketplace yet. Please check back soon.')
		).toBeTruthy();
		expect(screen.queryByRole('list', { name: 'Marketplace products' })).toBeNull();
	});

	it('filters products by the selected category', async () => {
		const user = userEvent.setup();
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		await user.selectOptions(screen.getByLabelText('Category'), 'Home Decor');

		expect(screen.getByText('Handwoven Traditional Mat')).toBeTruthy();
		expect(screen.queryByText('Traditional Wooden Mask')).toBeNull();
	});

	it('filters products by the selected community', async () => {
		const user = userEvent.setup();
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		await user.selectOptions(screen.getByLabelText('Community'), 'Mah Meri');

		expect(screen.getByText('Traditional Wooden Mask')).toBeTruthy();
		expect(screen.queryByText('Handwoven Traditional Mat')).toBeNull();
	});

	it('applies category and community filters together', async () => {
		const user = userEvent.setup();
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		await user.selectOptions(screen.getByLabelText('Category'), 'Traditional Art');
		await user.selectOptions(screen.getByLabelText('Community'), 'Semai');

		expect(
			screen.getByText('No products match the selected filters. Try clearing the filters.')
		).toBeTruthy();
		expect(screen.queryByRole('list', { name: 'Marketplace products' })).toBeNull();
	});

	it('clears active filters and shows all products again', async () => {
		const user = userEvent.setup();
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		await user.selectOptions(screen.getByLabelText('Category'), 'Home Decor');
		await user.click(screen.getByRole('button', { name: 'Clear filters' }));

		expect(screen.getByText('Traditional Wooden Mask')).toBeTruthy();
		expect(screen.getByText('Handwoven Traditional Mat')).toBeTruthy();
	});
});

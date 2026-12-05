/**
 * Tests for the marketplace listing page component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import MarketplacePage from '../../../src/routes/marketplace/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const seededProducts = [
	{
		id: '40000000-0000-4000-8000-000000000001',
		name: 'Mah Meri Wood-carving (demo listing)',
		priceLabel: 'Demo only — not for sale',
		category: 'Crafts',
		communityName: 'Mah Meri',
		imageUrl: null
	},
	{
		id: '40000000-0000-4000-8000-000000000002',
		name: 'Semai Handcrafted Item (demo listing)',
		priceLabel: 'Demo only — not for sale',
		category: 'Crafts',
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
			expect(screen.getByText(product.name)).toBeTruthy();
			expect(screen.getAllByText(product.priceLabel).length).toBeGreaterThan(0);
			expect(screen.getAllByText(product.category).length).toBeGreaterThan(0);
			expect(screen.getByText(product.communityName)).toBeTruthy();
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
});

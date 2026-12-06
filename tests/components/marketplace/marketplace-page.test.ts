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
		name: 'Handwoven Pandanus Mat',
		priceLabel: 'Demo only — not for sale',
		category: 'Home Decor',
		communityName: 'Semai',
		imageUrl: null
	}
];

const stewardProfile = {
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000001'
} as const;

const userProfile = { role: 'user', communityId: null } as const;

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

	it('shows the Manage products link for a signed-in steward', () => {
		render(MarketplacePage, {
			props: { data: { products: seededProducts, profile: stewardProfile } }
		});

		expect(screen.getByRole('link', { name: 'Manage products' }).getAttribute('href')).toBe(
			'/steward/products'
		);
	});

	it('hides the Manage products link for a non-steward user', () => {
		render(MarketplacePage, {
			props: { data: { products: seededProducts, profile: userProfile } }
		});

		expect(screen.queryByRole('link', { name: 'Manage products' })).toBeNull();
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

		expect(screen.getByText('Handwoven Pandanus Mat')).toBeTruthy();
		expect(screen.queryByText('Traditional Wooden Mask')).toBeNull();
	});

	it('filters products by the selected community', async () => {
		const user = userEvent.setup();
		render(MarketplacePage, { props: { data: { products: seededProducts } } });

		await user.selectOptions(screen.getByLabelText('Community'), 'Mah Meri');

		expect(screen.getByText('Traditional Wooden Mask')).toBeTruthy();
		expect(screen.queryByText('Handwoven Pandanus Mat')).toBeNull();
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
		expect(screen.getByText('Handwoven Pandanus Mat')).toBeTruthy();
	});
});

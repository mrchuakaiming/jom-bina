/**
 * Tests for the marketplace product card component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import ProductCard from '../../../src/lib/features/marketplace/components/ProductCard.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const productWithImage = {
	id: '40000000-0000-4000-8000-000000000001',
	name: 'Mah Meri Wood-carving (demo listing)',
	priceLabel: 'Demo only — not for sale',
	category: 'Crafts',
	communityName: 'Mah Meri',
	imageUrl: 'https://example.supabase.co/storage/v1/object/public/public-images/community/product.jpg'
};

const productWithoutImage = {
	id: '40000000-0000-4000-8000-000000000002',
	name: 'Semai Handcrafted Item (demo listing)',
	priceLabel: 'Demo only — not for sale',
	category: 'Crafts',
	communityName: 'Semai',
	imageUrl: null
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('ProductCard', () => {
	it('renders the product name, price label, category, and community', () => {
		render(ProductCard, { props: { product: productWithImage } });

		expect(screen.getByText('Mah Meri Wood-carving (demo listing)')).toBeTruthy();
		expect(screen.getByText('Demo only — not for sale')).toBeTruthy();
		expect(screen.getByText('Crafts')).toBeTruthy();
		expect(screen.getByText('Mah Meri')).toBeTruthy();
	});

	it('renders the product image with its name as alternative text', () => {
		render(ProductCard, { props: { product: productWithImage } });

		const image = screen.getByRole('img', { name: 'Mah Meri Wood-carving (demo listing)' });
		expect((image as HTMLImageElement).getAttribute('src')).toBe(productWithImage.imageUrl);
	});

	it('renders a placeholder instead of an image when none is available', () => {
		render(ProductCard, { props: { product: productWithoutImage } });

		expect(
			screen.getByRole('img', {
				name: 'No image available for Semai Handcrafted Item (demo listing)'
			})
		).toBeTruthy();
		expect(
			screen.queryByRole('img', { name: 'Semai Handcrafted Item (demo listing)' })
		).toBeNull();
	});
});

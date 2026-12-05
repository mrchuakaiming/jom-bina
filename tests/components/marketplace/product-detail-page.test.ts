/**
 * Tests for the marketplace product detail page component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import ProductDetailPage from '../../../src/routes/marketplace/[id]/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const product = {
	id: '40000000-0000-4000-8000-000000000001',
	name: 'Mah Meri Wood-carving (demo listing)',
	priceLabel: 'Demo only — not for sale',
	category: 'Crafts',
	communityName: 'Mah Meri',
	description: 'An illustrative catalogue entry inspired by community craft displays.',
	communityStory: 'The Mah Meri Cultural Village shares examples of community craft.',
	imageUrl: null
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Product detail page', () => {
	it('renders the product name, price label, category, community, description, and story', () => {
		render(ProductDetailPage, { props: { data: { product } } });

		expect(screen.getByRole('heading', { level: 1, name: product.name })).toBeTruthy();
		expect(screen.getByText(product.priceLabel)).toBeTruthy();
		expect(screen.getByText('About this product')).toBeTruthy();
		expect(screen.getByText(product.description)).toBeTruthy();
		expect(screen.getByText('Community story')).toBeTruthy();
		expect(screen.getByText(product.communityStory)).toBeTruthy();

		const metaParagraph = screen.getByText((content, element) => {
			return (
				element?.tagName === 'P' &&
				element.className.includes('product-page__meta') &&
				element.textContent?.replace(/\s+/g, ' ').trim() ===
					`${product.category} · From Mah Meri`
			);
		});
		expect(metaParagraph).toBeTruthy();
	});

	it('identifies the marketplace as a demo', () => {
		render(ProductDetailPage, { props: { data: { product } } });

		expect(
			screen.getByText(
				'This marketplace is a demo. Nothing here is for sale and no payments are taken.'
			)
		).toBeTruthy();
	});

	it('shows the demo-only notice when the purchase control is activated', async () => {
		const user = userEvent.setup();
		render(ProductDetailPage, { props: { data: { product } } });

		expect(screen.queryByRole('status')).toBeNull();

		await user.click(screen.getByRole('button', { name: 'Buy this product (demo)' }));

		expect(
			screen.getByText(
				'Purchasing is for demonstration only. This demo does not start checkout or collect any payment details.'
			)
		).toBeTruthy();
	});

	it('renders a placeholder instead of an image when none is available', () => {
		render(ProductDetailPage, { props: { data: { product } } });

		expect(
			screen.getByRole('img', {
				name: 'No image available for Mah Meri Wood-carving (demo listing)'
			})
		).toBeTruthy();
	});

	it('shows a not-found state with a way back to the marketplace', () => {
		render(ProductDetailPage, { props: { data: { product: null } } });

		expect(screen.getByRole('heading', { level: 1, name: 'Product not found' })).toBeTruthy();
		expect(
			screen.getByRole('link', { name: 'Return to the marketplace' }).getAttribute('href')
		).toBe('/marketplace');
	});

	it('never renders a payment form', () => {
		render(ProductDetailPage, { props: { data: { product } } });

		expect(document.querySelector('form input[type="text"]')).toBeNull();
		expect(document.querySelector('input[name="card-number"]')).toBeNull();
		expect(screen.queryByRole('button', { name: 'Pay now' })).toBeNull();
	});
});

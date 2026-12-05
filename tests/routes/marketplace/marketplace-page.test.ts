/**
 * Tests for the marketplace listing server load.
 */
import { describe, expect, it, vi } from 'vitest';

import { load } from '../../../src/routes/marketplace/+page.server';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

vi.mock('#lib/server/repositories/product-repository', () => ({
	getApprovedProducts: vi.fn(),
	ProductRepositoryError: class ProductRepositoryError extends Error {}
}));

import { getApprovedProducts, ProductRepositoryError } from '#lib/server/repositories/product-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createApprovedProduct(overrides: Record<string, unknown> = {}) {
	return {
		id: '40000000-0000-4000-8000-000000000001',
		communityId: '10000000-0000-4000-8000-000000000001',
		communityName: 'Mah Meri',
		communitySlug: 'mah-meri',
		name: 'Mah Meri Wood-carving (demo listing)',
		description: 'A description.',
		communityStory: 'A community story.',
		category: 'Crafts',
		priceLabel: 'Demo only — not for sale',
		imagePath: null,
		approvalStatus: 'approved',
		pendingEditStatus: null,
		...overrides
	};
}

function createLoadEvent() {
	return {
		locals: {
			supabase: { marker: 'request-scoped-client' }
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('GET /marketplace load', () => {
	it('returns approved products mapped to listing summaries', async () => {
		const approvedProducts = [
			createApprovedProduct(),
			createApprovedProduct({
				id: '40000000-0000-4000-8000-000000000002',
				communityId: '10000000-0000-4000-8000-000000000002',
				communityName: 'Semai',
				communitySlug: 'semai',
				name: 'Semai Handcrafted Item (demo listing)'
			})
		];
		vi.mocked(getApprovedProducts).mockResolvedValue(approvedProducts);

		const result = await load(createLoadEvent() as never);

		expect(getApprovedProducts).toHaveBeenCalledWith({ marker: 'request-scoped-client' });
		expect(result.products).toEqual([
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
		]);
	});

	it('builds a public image URL for products with an image path', async () => {
		vi.mocked(getApprovedProducts).mockResolvedValue([
			createApprovedProduct({
				imagePath: '10000000-0000-4000-8000-000000000001/wood carving.jpg'
			})
		]);

		const result = await load(createLoadEvent() as never);

		expect(result.products[0].imageUrl).toBe(
			'https://test.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000001/wood%20carving.jpg'
		);
	});

	it('returns no products when the catalogue is empty', async () => {
		vi.mocked(getApprovedProducts).mockResolvedValue([]);

		const result = await load(createLoadEvent() as never);

		expect(result.products).toEqual([]);
	});

	it('throws a 500 error when the catalogue cannot be loaded', async () => {
		vi.mocked(getApprovedProducts).mockRejectedValue(
			new ProductRepositoryError('Unable to load marketplace products.')
		);

		await expect(load(createLoadEvent() as never)).rejects.toMatchObject({
			status: 500
		});
	});
});

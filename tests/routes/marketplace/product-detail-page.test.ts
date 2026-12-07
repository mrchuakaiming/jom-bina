/**
 * Tests for the marketplace product detail server load.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

vi.mock('#lib/server/repositories/product-repository', () => ({
	getApprovedProductById: vi.fn(),
	ProductRepositoryError: class ProductRepositoryError extends Error {}
}));

vi.mock('#lib/domain/product-validation', () => ({
	ProductValidationError: class ProductValidationError extends Error {}
}));

import { getApprovedProductById, ProductRepositoryError } from '#lib/server/repositories/product-repository';
import { ProductValidationError } from '#lib/domain/product-validation';
import { load } from '../../../src/routes/marketplace/[id]/+page.server';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createEvent(productId: string) {
	return {
		params: { id: productId },
		locals: {
			supabase: { marker: 'request-scoped-client' }
		}
	};
}

const approvedProduct = {
	id: '40000000-0000-4000-8000-000000000001',
	communityId: '10000000-0000-4000-8000-000000000001',
	communityName: 'Mah Meri',
	communitySlug: 'mah-meri',
	name: 'Traditional Wooden Mask',
	description: 'A description.',
	communityStory: 'A community story.',
	category: 'Traditional Art',
	priceLabel: 'Demo only — not for sale',
	imagePath: null as string | null,
	approvalStatus: 'approved' as const,
	pendingEditStatus: null
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('GET /marketplace/[id] load', () => {
	it('returns the approved product mapped to its detail shape', async () => {
		vi.mocked(getApprovedProductById).mockResolvedValue(approvedProduct);

		const result = await load(createEvent(approvedProduct.id) as never);

		expect(getApprovedProductById).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			approvedProduct.id
		);
		expect(result.product).toEqual({
			id: approvedProduct.id,
			name: approvedProduct.name,
			priceLabel: approvedProduct.priceLabel,
			category: approvedProduct.category,
			communityName: approvedProduct.communityName,
			description: approvedProduct.description,
			communityStory: approvedProduct.communityStory,
			imageUrl: null
		});
	});

	it('builds a public image URL for a product with an image path', async () => {
		vi.mocked(getApprovedProductById).mockResolvedValue({
			...approvedProduct,
			imagePath: '10000000-0000-4000-8000-000000000001/carving.jpg'
		});

		const result = await load(createEvent(approvedProduct.id) as never);

		expect(result.product?.imageUrl).toBe(
			'https://test.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000001/carving.jpg'
		);
	});

	it('returns no product when it is missing or not publicly available', async () => {
		vi.mocked(getApprovedProductById).mockResolvedValue(null);

		const result = await load(createEvent(approvedProduct.id) as never);

		expect(result.product).toBeNull();
	});

	it('throws a 500 error when the product cannot be loaded', async () => {
		vi.mocked(getApprovedProductById).mockRejectedValue(
			new ProductRepositoryError('Unable to load this product.')
		);

		await expect(load(createEvent(approvedProduct.id) as never)).rejects.toMatchObject({
			status: 500
		});
	});

	it('throws a 404 error for a malformed product ID instead of a 500', async () => {
		vi.mocked(getApprovedProductById).mockRejectedValue(
			new ProductValidationError('The product ID is invalid.')
		);

		await expect(
			load(createEvent('not-a-uuid') as never)
		).rejects.toMatchObject({
			status: 404
		});
	});
});

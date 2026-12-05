/**
 * Tests for steward product repository write operations.
 */
import { describe, expect, it, vi } from 'vitest';

import type { PermissionProfile } from '../../../src/lib/domain/permissions';
import { ProductValidationError } from '../../../src/lib/domain/product-validation';
import {
	createProduct,
	deleteProduct,
	getProductById,
	requireProductManagementScope,
	updateProduct,
	ProductRepositoryError
} from '../../../src/lib/server/repositories/product-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const stewardProfileA: PermissionProfile = {
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000001',
	organisationId: null
};

const stewardProfileB: PermissionProfile = {
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000002',
	organisationId: null
};

const userProfile: PermissionProfile = {
	role: 'user',
	communityId: null,
	organisationId: null
};

const validInput = {
	name: 'Carved figure',
	description: 'A description.',
	communityStory: 'A community story.',
	category: 'Crafts',
	priceLabel: 'Demo only — not for sale',
	imagePath: null,
	communityId: '10000000-0000-4000-8000-000000000001'
};

const PRODUCT_ID = '40000000-0000-4000-8000-000000000001';

function createSelectSingleResult(id: string) {
	return { data: { id }, error: null };
}

/**
 * Builds a Supabase query-builder mock that supports the chained calls used by
 * the repository: from().insert().select().single(), from().select().eq()...
 * .maybeSingle(), from().update().eq(), and from().delete().eq().
 */
function createQueryBuilder(finalResult: { data: unknown; error: unknown }) {
	const builder: Record<string, unknown> = {};
	const chain = () => builder;

	builder.insert = vi.fn().mockReturnValue({
		select: vi.fn().mockReturnValue({
			single: vi.fn().mockResolvedValue(finalResult)
		})
	});
	builder.select = vi.fn().mockReturnValue(chain());
	builder.eq = vi.fn().mockReturnValue(chain());
	builder.order = vi.fn().mockResolvedValue(finalResult);
	builder.maybeSingle = vi.fn().mockResolvedValue(finalResult);
	builder.single = vi.fn().mockResolvedValue(finalResult);
	builder.update = vi.fn().mockReturnValue(chain());
	builder.delete = vi.fn().mockReturnValue(chain());

	return builder as never;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('requireProductManagementScope', () => {
	it('allows a steward for their linked community', () => {
		expect(() =>
			requireProductManagementScope(stewardProfileA, stewardProfileA.communityId)
		).not.toThrow();
	});

	it('rejects a steward for another community', () => {
		expect(() => requireProductManagementScope(stewardProfileA, stewardProfileB.communityId)).toThrow(
			ProductRepositoryError
		);
	});

	it('rejects a non-steward profile', () => {
		expect(() => requireProductManagementScope(userProfile, stewardProfileA.communityId)).toThrow(
			ProductRepositoryError
		);
	});
});

describe('createProduct', () => {
	it('inserts the product as pending for the trusted community', async () => {
		const builder = createQueryBuilder(
			createSelectSingleResult('40000000-0000-4000-8000-000000000099')
		);
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const createdId = await createProduct(supabase as never, validInput);

		expect(createdId).toBe('40000000-0000-4000-8000-000000000099');
		expect(supabase.from).toHaveBeenCalledWith('products');
		expect(vi.mocked(builder.insert)).toHaveBeenCalledWith(
			expect.objectContaining({
				community_id: validInput.communityId,
				approval_status: 'pending'
			})
		);
	});

	it('throws a repository error when the insert is rejected', async () => {
		const builder = createQueryBuilder({ data: null, error: { message: 'rejected' } });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(createProduct(supabase as never, validInput)).rejects.toThrow(
			ProductRepositoryError
		);
	});
});

describe('updateProduct', () => {
	it('stores an approved-product edit as a pending edit for admin review', async () => {
		const existingProduct = {
			id: PRODUCT_ID,
			community_id: validInput.communityId,
			name: 'Old name',
			description: 'Old description',
			community_story: 'Old story',
			category: 'Crafts',
			price_label: 'Old label',
			image_path: null,
			approval_status: 'approved',
			pending_edit_status: null,
			community: { name: 'Mah Meri', slug: 'mah-meri' }
		};

		const readBuilder = createQueryBuilder({ data: existingProduct, error: null });
		const writeBuilder = createQueryBuilder({ data: null, error: null });
		const supabase = {
			from: vi
				.fn()
				.mockReturnValueOnce(readBuilder)
				.mockReturnValueOnce(writeBuilder)
		};

		await updateProduct(supabase as never, PRODUCT_ID, stewardProfileA, validInput);

		const updateArgument = vi.mocked(writeBuilder.update).mock.calls[0][0] as Record<
			string,
			unknown
		>;
		expect(updateArgument.pending_edit_status).toBe('pending');
		expect(updateArgument.pending_name).toBe(validInput.name);
		// Approved public values must stay unchanged; the trigger rejects any
		// update touching them.
		expect(updateArgument.name).toBeUndefined();
		expect(updateArgument.description).toBeUndefined();
		expect(updateArgument.category).toBeUndefined();
	});

	it('updates a pending product in place without a pending-edit record', async () => {
		const existingProduct = {
			id: PRODUCT_ID,
			community_id: validInput.communityId,
			name: 'Old name',
			description: 'Old description',
			community_story: 'Old story',
			category: 'Crafts',
			price_label: 'Old label',
			image_path: null,
			approval_status: 'pending',
			pending_edit_status: null,
			community: { name: 'Mah Meri', slug: 'mah-meri' }
		};

		const readBuilder = createQueryBuilder({ data: existingProduct, error: null });
		const writeBuilder = createQueryBuilder({ data: null, error: null });
		const supabase = {
			from: vi
				.fn()
				.mockReturnValueOnce(readBuilder)
				.mockReturnValueOnce(writeBuilder)
		};

		await updateProduct(supabase as never, PRODUCT_ID, stewardProfileA, validInput);

		const updateArgument = vi.mocked(writeBuilder.update).mock.calls[0][0] as Record<
			string,
			unknown
		>;
		expect(updateArgument.pending_edit_status).toBeUndefined();
		expect(updateArgument.approval_status).toBe('pending');
	});

	it('throws a scope error before writing for another community\'s product', async () => {
		const existingProduct = {
			id: PRODUCT_ID,
			community_id: '10000000-0000-4000-8000-000000000009',
			name: 'Other product',
			description: 'd',
			community_story: 's',
			category: 'Crafts',
			price_label: 'l',
			image_path: null,
			approval_status: 'approved',
			pending_edit_status: null,
			community: { name: 'Other', slug: 'other' }
		};

		const readBuilder = createQueryBuilder({ data: existingProduct, error: null });
		const supabase = { from: vi.fn().mockReturnValue(readBuilder) };

		await expect(
			updateProduct(supabase as never, PRODUCT_ID, stewardProfileA, validInput)
		).rejects.toThrow(ProductRepositoryError);
		expect(supabase.from).toHaveBeenCalledTimes(1);
	});
});

describe('deleteProduct', () => {
	it('deletes the steward\'s own community product', async () => {
		const existingProduct = {
			id: PRODUCT_ID,
			community_id: validInput.communityId,
			name: 'Carved figure',
			description: 'd',
			community_story: 's',
			category: 'Crafts',
			price_label: 'l',
			image_path: null,
			approval_status: 'approved',
			pending_edit_status: null,
			community: { name: 'Mah Meri', slug: 'mah-meri' }
		};

		const readBuilder = createQueryBuilder({ data: existingProduct, error: null });
		const writeBuilder = createQueryBuilder({ data: null, error: null });
		const supabase = {
			from: vi
				.fn()
				.mockReturnValueOnce(readBuilder)
				.mockReturnValueOnce(writeBuilder)
		};

		await expect(
			deleteProduct(supabase as never, PRODUCT_ID, stewardProfileA)
		).resolves.toBeUndefined();
		expect(vi.mocked(writeBuilder.delete)).toHaveBeenCalled();
	});

	it('throws a scope error for another community\'s product without deleting', async () => {
		const existingProduct = {
			id: PRODUCT_ID,
			community_id: '10000000-0000-4000-8000-000000000009',
			name: 'Other product',
			description: 'd',
			community_story: 's',
			category: 'Crafts',
			price_label: 'l',
			image_path: null,
			approval_status: 'approved',
			pending_edit_status: null,
			community: { name: 'Other', slug: 'other' }
		};

		const readBuilder = createQueryBuilder({ data: existingProduct, error: null });
		const supabase = { from: vi.fn().mockReturnValue(readBuilder) };

		await expect(
			deleteProduct(supabase as never, PRODUCT_ID, stewardProfileA)
		).rejects.toThrow(ProductRepositoryError);
		expect(supabase.from).toHaveBeenCalledTimes(1);
	});
});

describe('getProductById', () => {
	it('returns null for a missing product', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const product = await getProductById(supabase as never, PRODUCT_ID);

		expect(product).toBeNull();
	});

	it('throws a validation error for a malformed ID', async () => {
		const supabase = { from: vi.fn() };

		await expect(getProductById(supabase as never, 'not-a-uuid')).rejects.toThrow(
			new ProductValidationError('The product ID is invalid.', 'productId')
		);
	});
});

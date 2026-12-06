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
	getPendingProductReviews,
	requireProductManagementScope,
	reviewPendingProduct,
	updateProduct,
	ProductRepositoryError
} from '../../../src/lib/server/repositories/product-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID_A = '10000000-0000-4000-8000-000000000001';
const COMMUNITY_ID_B = '10000000-0000-4000-8000-000000000002';

const stewardProfileA: PermissionProfile = {
	role: 'steward',
	communityId: COMMUNITY_ID_A,
	organisationId: null
};

const stewardProfileB: PermissionProfile = {
	role: 'steward',
	communityId: COMMUNITY_ID_B,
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
type QueryBuilderMock = {
	insert: ReturnType<typeof vi.fn>;
	select: ReturnType<typeof vi.fn>;
	eq: ReturnType<typeof vi.fn>;
	or: ReturnType<typeof vi.fn>;
	order: ReturnType<typeof vi.fn>;
	maybeSingle: ReturnType<typeof vi.fn>;
	single: ReturnType<typeof vi.fn>;
	update: ReturnType<typeof vi.fn>;
	delete: ReturnType<typeof vi.fn>;
};

function createQueryBuilder(finalResult: { data: unknown; error: unknown }): QueryBuilderMock {
	const builder: Record<string, unknown> = {};
	const chain = () => builder;

	builder.insert = vi.fn().mockReturnValue({
		select: vi.fn().mockReturnValue({
			single: vi.fn().mockResolvedValue(finalResult)
		})
	});
	builder.select = vi.fn().mockReturnValue(chain());
	builder.eq = vi.fn().mockReturnValue(chain());
	builder.or = vi.fn().mockReturnValue(chain());
	builder.order = vi.fn().mockResolvedValue(finalResult);
	builder.maybeSingle = vi.fn().mockResolvedValue(finalResult);
	builder.single = vi.fn().mockResolvedValue(finalResult);
	builder.update = vi.fn().mockReturnValue(chain());
	builder.delete = vi.fn().mockReturnValue(chain());

	return builder as unknown as QueryBuilderMock;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('requireProductManagementScope', () => {
	it('allows a steward for their linked community', () => {
		expect(() => requireProductManagementScope(stewardProfileA, COMMUNITY_ID_A)).not.toThrow();
	});

	it('rejects a steward for another community', () => {
		expect(() => requireProductManagementScope(stewardProfileA, COMMUNITY_ID_B)).toThrow(
			ProductRepositoryError
		);
	});

	it('rejects a non-steward profile', () => {
		expect(() => requireProductManagementScope(userProfile, COMMUNITY_ID_A)).toThrow(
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
			pending_name: null,
			pending_description: null,
			pending_community_story: null,
			pending_category: null,
			pending_price_label: null,
			pending_image_path: null,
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
			pending_name: null,
			pending_description: null,
			pending_community_story: null,
			pending_category: null,
			pending_price_label: null,
			pending_image_path: null,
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
			pending_name: null,
			pending_description: null,
			pending_community_story: null,
			pending_category: null,
			pending_price_label: null,
			pending_image_path: null,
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
			pending_name: null,
			pending_description: null,
			pending_community_story: null,
			pending_category: null,
			pending_price_label: null,
			pending_image_path: null,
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
			pending_name: null,
			pending_description: null,
			pending_community_story: null,
			pending_category: null,
			pending_price_label: null,
			pending_image_path: null,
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

const adminProfile: PermissionProfile = {
	role: 'admin',
	communityId: null,
	organisationId: null
};

function createReviewRow(overrides: Record<string, unknown> = {}) {
	return {
		id: PRODUCT_ID,
		community_id: validInput.communityId,
		name: 'Carved figure',
		description: 'd',
		community_story: 's',
		category: 'Crafts',
		price_label: 'l',
		image_path: null,
		approval_status: 'pending',
		pending_edit_status: null,
		pending_name: null,
		pending_description: null,
		pending_community_story: null,
		pending_category: null,
		pending_price_label: null,
		pending_image_path: null,
		community: { name: 'Mah Meri', slug: 'mah-meri' },
		...overrides
	};
}

describe('getPendingProductReviews', () => {
	it('returns a pending submission with its submitted values', async () => {
		const row = createReviewRow();
		const builder = createQueryBuilder({ data: [row], error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const reviews = await getPendingProductReviews(supabase as never);

		expect(reviews).toEqual([
			{
				kind: 'submission',
				id: PRODUCT_ID,
				communityId: validInput.communityId,
				communityName: 'Mah Meri',
				name: 'Carved figure',
				description: 'd',
				communityStory: 's',
				category: 'Crafts',
				priceLabel: 'l',
				imagePath: null
			}
		]);
	});

	it('returns a pending edit with the edited values the admin is reviewing', async () => {
		const row = createReviewRow({
			approval_status: 'approved',
			pending_edit_status: 'pending',
			pending_name: 'Edited name',
			pending_description: 'Edited description',
			pending_community_story: 'Edited story',
			pending_category: 'Edited category',
			pending_price_label: 'Edited price',
			pending_image_path: '10000000-0000-4000-8000-000000000001/edited.png'
		});
		const builder = createQueryBuilder({ data: [row], error: null });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		const reviews = await getPendingProductReviews(supabase as never);

		expect(reviews).toEqual([
			{
				kind: 'edit',
				id: PRODUCT_ID,
				communityId: validInput.communityId,
				communityName: 'Mah Meri',
				name: 'Edited name',
				description: 'Edited description',
				communityStory: 'Edited story',
				category: 'Edited category',
				priceLabel: 'Edited price',
				imagePath: '10000000-0000-4000-8000-000000000001/edited.png'
			}
		]);
	});

	it('throws a repository error when the review queue cannot be loaded', async () => {
		const builder = createQueryBuilder({ data: null, error: new Error('db down') });
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await expect(getPendingProductReviews(supabase as never)).rejects.toThrow(
			ProductRepositoryError
		);
	});
});

describe('reviewPendingProduct', () => {
	it('approves a pending submission and records the comment', async () => {
		const readBuilder = createQueryBuilder({ data: createReviewRow(), error: null });
		const writeBuilder = createQueryBuilder({ data: null, error: null });
		const supabase = {
			from: vi.fn().mockReturnValueOnce(readBuilder).mockReturnValueOnce(writeBuilder)
		};

		const result = await reviewPendingProduct(
			supabase as never,
			adminProfile,
			PRODUCT_ID,
			'approved',
			''
		);

		expect(vi.mocked(writeBuilder.update)).toHaveBeenCalledWith(
			expect.objectContaining({ approval_status: 'approved', review_comment: null })
		);
		expect(result).toEqual({ ok: true, message: 'Product approved and published.' });
	});

	it('approves a pending edit instead of the public values', async () => {
		const readBuilder = createQueryBuilder({
			data: createReviewRow({
				approval_status: 'approved',
				pending_edit_status: 'pending',
				pending_name: 'Edited name'
			}),
			error: null
		});
		const writeBuilder = createQueryBuilder({ data: null, error: null });
		const supabase = {
			from: vi.fn().mockReturnValueOnce(readBuilder).mockReturnValueOnce(writeBuilder)
		};

		const result = await reviewPendingProduct(
			supabase as never,
			adminProfile,
			PRODUCT_ID,
			'approved'
		);

		expect(vi.mocked(writeBuilder.update)).toHaveBeenCalledWith(
			expect.objectContaining({ pending_edit_status: 'approved' })
		);
		expect(result).toEqual({ ok: true, message: 'Product approved and published.' });
	});

	it('rejects a submission with the admin reason stored as the comment', async () => {
		const readBuilder = createQueryBuilder({ data: createReviewRow(), error: null });
		const writeBuilder = createQueryBuilder({ data: null, error: null });
		const supabase = {
			from: vi.fn().mockReturnValueOnce(readBuilder).mockReturnValueOnce(writeBuilder)
		};

		const result = await reviewPendingProduct(
			supabase as never,
			adminProfile,
			PRODUCT_ID,
			'rejected',
			'Please add a clearer description.'
		);

		expect(vi.mocked(writeBuilder.update)).toHaveBeenCalledWith(
			expect.objectContaining({ approval_status: 'rejected', review_comment: 'Please add a clearer description.' })
		);
		expect(result).toEqual({ ok: true, message: 'Product rejected and kept unpublished.' });
	});

	it('asks for a reason before rejecting a product', async () => {
		const supabase = { from: vi.fn() };

		const result = await reviewPendingProduct(
			supabase as never,
			adminProfile,
			PRODUCT_ID,
			'rejected',
			'   '
		);

		expect(supabase.from).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Please add a reason when rejecting a product.' });
	});

	it('rejects a non-admin account without writing', async () => {
		const supabase = { from: vi.fn() };

		const result = await reviewPendingProduct(
			supabase as never,
			userProfile,
			PRODUCT_ID,
			'approved'
		);

		expect(supabase.from).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Only admins can review products.' });
	});

	it('refuses to review a product that is not waiting for review', async () => {
		const readBuilder = createQueryBuilder({
			data: createReviewRow({ approval_status: 'approved' }),
			error: null
		});
		const supabase = { from: vi.fn().mockReturnValueOnce(readBuilder) };

		const result = await reviewPendingProduct(
			supabase as never,
			adminProfile,
			PRODUCT_ID,
			'approved'
		);

		expect(supabase.from).toHaveBeenCalledTimes(1);
		expect(result).toEqual({ ok: false, message: 'This product is not waiting for review.' });
	});
});

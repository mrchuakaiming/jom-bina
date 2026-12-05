/** Server-side product reads and writes backed by the authenticated Supabase client. */
import type { SupabaseClient } from '@supabase/supabase-js';

import { isProductUuid, ProductValidationError, type ProductInput } from '#lib/domain/product-validation.js';
import { isAdmin, isSteward, type PermissionProfile } from '#lib/domain/permissions.js';

/** Product information returned by marketplace and steward catalogue reads. */
export type Product = {
	id: string;
	communityId: string;
	communityName: string;
	communitySlug: string;
	name: string;
	description: string;
	communityStory: string;
	category: string;
	priceLabel: string;
	imagePath: string | null;
	approvalStatus: 'pending' | 'approved' | 'rejected';
	pendingEditStatus: 'pending' | null;
};

/** A safe error type for product reads; database details stay server-side. */
export class ProductRepositoryError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ProductRepositoryError';
	}
}

type ProductRow = {
	id: string;
	community_id: string;
	name: string;
	description: string;
	community_story: string;
	category: string;
	price_label: string;
	image_path: string | null;
	approval_status: Product['approvalStatus'];
	pending_edit_status: 'pending' | 'approved' | 'rejected' | null;
	community: { name: string; slug: string };
};

const PRODUCT_COLUMNS =
	'id, community_id, name, description, community_story, category, price_label, image_path, approval_status, pending_edit_status, community:communities(name, slug)';

function isProductRow(value: unknown): value is ProductRow {
	if (typeof value !== 'object' || value === null) {
		return false;
	}

	const row = value as Record<string, unknown>;
	const community = row.community;
	const hasCommunity =
		typeof community === 'object' &&
		community !== null &&
		typeof (community as Record<string, unknown>).name === 'string' &&
		typeof (community as Record<string, unknown>).slug === 'string';

	return (
		typeof row.id === 'string' &&
		typeof row.community_id === 'string' &&
		typeof row.name === 'string' &&
		typeof row.description === 'string' &&
		typeof row.community_story === 'string' &&
		typeof row.category === 'string' &&
		typeof row.price_label === 'string' &&
		(row.image_path === null || typeof row.image_path === 'string') &&
		(row.approval_status === 'pending' ||
			row.approval_status === 'approved' ||
			row.approval_status === 'rejected') &&
		(row.pending_edit_status === null ||
			row.pending_edit_status === 'pending' ||
			row.pending_edit_status === 'approved' ||
			row.pending_edit_status === 'rejected') &&
		hasCommunity
	);
}

function parseProductRow(value: unknown): ProductRow {
	if (!isProductRow(value)) {
		throw new ProductRepositoryError('The product record has an unexpected shape.');
	}

	return value;
}

function parseProductRows(value: unknown): Product[] {
	if (!Array.isArray(value)) {
		throw new ProductRepositoryError('The product catalogue has an unexpected shape.');
	}

	return value.map((row: unknown) => toProduct(parseProductRow(row)));
}

function toProduct(row: ProductRow): Product {
	return {
		id: row.id,
		communityId: row.community_id,
		communityName: row.community.name,
		communitySlug: row.community.slug,
		name: row.name,
		description: row.description,
		communityStory: row.community_story,
		category: row.category,
		priceLabel: row.price_label,
		imagePath: row.image_path,
		approvalStatus: row.approval_status,
		pendingEditStatus: row.pending_edit_status === 'pending' ? 'pending' : null
	};
}

/**
 * Loads the approved catalogue for the signed-in marketplace.
 * RLS provides the authorization boundary; the status filter also keeps this
 * query limited to products intended for the public catalogue.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Approved products ordered by name.
 * @throws ProductRepositoryError when Supabase cannot load the catalogue.
 */
export async function getApprovedProducts(supabase: SupabaseClient): Promise<Product[]> {
	const { data, error } = await supabase
		.from('products')
		.select(PRODUCT_COLUMNS)
		.eq('approval_status', 'approved')
		.order('name', { ascending: true });

	if (error) {
		throw new ProductRepositoryError('Unable to load marketplace products.');
	}

	return parseProductRows(data);
}

/**
 * Loads one approved product for its signed-in detail page.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param productId - Product ID from the route.
 * @returns The approved product, or null when it is missing or unapproved.
 * @throws ProductValidationError for a malformed ID and ProductRepositoryError on query failure.
 */
export async function getApprovedProductById(
	supabase: SupabaseClient,
	productId: string
): Promise<Product | null> {
	if (!isProductUuid(productId)) {
		throw new ProductValidationError('The product ID is invalid.', 'productId');
	}

	const { data, error } = await supabase
		.from('products')
		.select(PRODUCT_COLUMNS)
		.eq('id', productId)
		.eq('approval_status', 'approved')
		.maybeSingle();

	if (error) {
		throw new ProductRepositoryError('Unable to load this product.');
	}

	return data ? toProduct(parseProductRow(data)) : null;
}

/**
 * Loads products in the authenticated steward's own community for management.
 * The scope is taken from the trusted profile, never from route or form input.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @returns Products belonging to the steward's community, including submissions.
 * @throws ProductRepositoryError when the profile lacks steward scope or the query fails.
 */
export async function getStewardProducts(
	supabase: SupabaseClient,
	profile: PermissionProfile
): Promise<Product[]> {
	if (!isSteward(profile) || !profile.communityId) {
		throw new ProductRepositoryError('Only a community steward can manage products.');
	}

	const { data, error } = await supabase
		.from('products')
		.select(PRODUCT_COLUMNS)
		.eq('community_id', profile.communityId)
		.order('name', { ascending: true });

	if (error) {
		throw new ProductRepositoryError('Unable to load this community’s products.');
	}

	return parseProductRows(data);
}

/**
 * Confirms the trusted profile can manage products in the specified community.
 *
 * @param profile - Trusted profile loaded from the authenticated session.
 * @param communityId - Community ID targeted by a server action.
 * @throws ProductRepositoryError when the profile is not authorized for the community.
 */
export function requireProductManagementScope(
	profile: PermissionProfile,
	communityId: string
): void {
	if (isAdmin(profile)) {
		return;
	}

	if (!isSteward(profile) || profile.communityId !== communityId) {
		throw new ProductRepositoryError('You cannot manage products for this community.');
	}
}

/**
 * Inserts a new product for the steward's linked community.
 *
 * New products always start as pending admin approval; the status is set
 * server-side and never taken from form input. Row Level Security and the
 * moderation trigger provide the database boundary.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param input - Validated product values including the trusted community ID.
 * @returns The created product's ID.
 * @throws ProductRepositoryError when the insert is rejected.
 */
export async function createProduct(
	supabase: SupabaseClient,
	input: ProductInput & { communityId: string }
): Promise<string> {
	const { data, error } = await supabase
		.from('products')
		.insert({
			community_id: input.communityId,
			name: input.name,
			description: input.description,
			community_story: input.communityStory,
			category: input.category,
			price_label: input.priceLabel,
			image_path: input.imagePath,
			approval_status: 'pending'
		})
		.select('id')
		.single();

	if (error || !data) {
		throw new ProductRepositoryError('Unable to save this product. Please try again.');
	}

	const createdId = (data as { id: unknown }).id;

	if (typeof createdId !== 'string') {
		throw new ProductRepositoryError('The saved product returned an unexpected result.');
	}

	return createdId;
}

/**
 * Loads a single product by ID without filtering by approval status, for
 * steward management of their own community's products.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param productId - Product ID from the route.
 * @returns The product, or null when it does not exist.
 * @throws ProductValidationError for a malformed ID and ProductRepositoryError on query failure.
 */
export async function getProductById(
	supabase: SupabaseClient,
	productId: string
): Promise<Product | null> {
	if (!isProductUuid(productId)) {
		throw new ProductValidationError('The product ID is invalid.', 'productId');
	}

	const { data, error } = await supabase
		.from('products')
		.select(PRODUCT_COLUMNS)
		.eq('id', productId)
		.maybeSingle();

	if (error) {
		throw new ProductRepositoryError('Unable to load this product.');
	}

	return data ? toProduct(parseProductRow(data)) : null;
}

/**
 * Saves a steward's edit to their community's product.
 *
 * For an approved product, the changed values are stored as pending columns
 * for admin review and the approved values stay public. For a pending or
 * rejected product, the values update in place while it remains unpublished.
 * The database trigger enforces these transitions.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param productId - ID of the product being edited.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @param input - Validated product values including the trusted community ID.
 * @throws ProductRepositoryError when the product is missing, belongs to
 * another community, or the update is rejected.
 */
export async function updateProduct(
	supabase: SupabaseClient,
	productId: string,
	profile: PermissionProfile,
	input: ProductInput & { communityId: string }
): Promise<void> {
	requireProductManagementScope(profile, input.communityId);

	const existingProduct = await getProductById(supabase, productId);

	if (!existingProduct) {
		throw new ProductRepositoryError('This product no longer exists.');
	}

	requireProductManagementScope(profile, existingProduct.communityId);

	// For an approved product the public columns must stay unchanged; the
	// edited values go to the pending columns for admin review. The database
	// trigger rejects any change to approved public values.
	const update: Record<string, unknown> =
		existingProduct.approvalStatus === 'approved'
			? {
					pending_name: input.name,
					pending_description: input.description,
					pending_community_story: input.communityStory,
					pending_category: input.category,
					pending_price_label: input.priceLabel,
					pending_image_path: input.imagePath,
					pending_edit_status: 'pending'
				}
			: {
					name: input.name,
					description: input.description,
					community_story: input.communityStory,
					category: input.category,
					price_label: input.priceLabel,
					image_path: input.imagePath,
					approval_status: 'pending'
				};

	const { error } = await supabase.from('products').update(update).eq('id', productId);

	if (error) {
		throw new ProductRepositoryError('Unable to save this edit. Please try again.');
	}
}

/**
 * Deletes a product belonging to the authenticated steward's community.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param productId - ID of the product being deleted.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @throws ProductRepositoryError when the product is missing, belongs to
 * another community, or the delete is rejected.
 */
export async function deleteProduct(
	supabase: SupabaseClient,
	productId: string,
	profile: PermissionProfile
): Promise<void> {
	const existingProduct = await getProductById(supabase, productId);

	if (!existingProduct) {
		throw new ProductRepositoryError('This product no longer exists.');
	}

	requireProductManagementScope(profile, existingProduct.communityId);

	const { error } = await supabase.from('products').delete().eq('id', productId);

	if (error) {
		throw new ProductRepositoryError('Unable to delete this product. Please try again.');
	}
}

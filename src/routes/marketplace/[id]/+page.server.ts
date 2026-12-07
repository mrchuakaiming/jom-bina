/**
 * Marketplace product detail server load for signed-in users.
 */
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { buildPublicImageUrl } from '#lib/domain/public-image.js';
import { ProductValidationError } from '#lib/domain/product-validation.js';
import {
	getApprovedProductById,
	ProductRepositoryError
} from '#lib/server/repositories/product-repository.js';
import type { ProductDetail } from '#lib/features/marketplace/marketplace.types.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads one approved product for the signed-in detail page.
 *
 * Unauthenticated requests never reach this load because the global auth gate
 * in `hooks.server.ts` redirects them to sign-in first, and the `products`
 * RLS policies deny reads to unauthenticated roles at the database boundary.
 *
 * @param event - SvelteKit server load event with the route product ID.
 * @returns The approved product detail, or null when it does not exist or is
 * not publicly available.
 * @throws HttpError 404 when the product ID is malformed, and 500 when the
 * product cannot be loaded.
 */
export const load: PageServerLoad = async ({ locals, params }) => {
	let product;

	try {
		product = await getApprovedProductById(locals.supabase, params.id);
	} catch (loadError) {
		if (loadError instanceof ProductValidationError) {
			// A malformed ID is a missing product for the visitor, matching the
			// not-found branch below for well-formed unknown IDs.
			throw error(404, 'Product not found');
		}

		if (loadError instanceof ProductRepositoryError) {
			throw error(500, 'We could not load this product right now. Please try again shortly.');
		}

		throw loadError;
	}

	if (!product) {
		return {
			product: null
		};
	}

	const productDetail: ProductDetail = {
		id: product.id,
		name: product.name,
		priceLabel: product.priceLabel,
		category: product.category,
		communityName: product.communityName,
		description: product.description,
		communityStory: product.communityStory,
		imageUrl:
			product.imagePath === null
				? null
				: buildPublicImageUrl(PUBLIC_SUPABASE_URL, product.imagePath)
	};

	return {
		product: productDetail
	};
};

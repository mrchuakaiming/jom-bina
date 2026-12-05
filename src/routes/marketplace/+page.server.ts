/**
 * Marketplace listing server load for signed-in users.
 */
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { buildPublicImageUrl } from '#lib/domain/public-image.js';
import { getApprovedProducts, ProductRepositoryError } from '#lib/server/repositories/product-repository.js';
import type { ProductSummary } from '#lib/features/marketplace/marketplace.types.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the approved product catalogue for the signed-in marketplace.
 *
 * Unauthenticated requests never reach this load because the global auth gate
 * in `hooks.server.ts` redirects them to sign-in first, and the `products`
 * RLS policies deny reads to unauthenticated roles at the database boundary.
 *
 * @param event - SvelteKit server load event with the Supabase client.
 * @returns Product summaries for the marketplace listing.
 * @throws HttpError 500 when the catalogue cannot be loaded.
 */
export const load: PageServerLoad = async ({ locals }) => {
	try {
		const products = await getApprovedProducts(locals.supabase);

		const productSummaries: ProductSummary[] = products.map((product) => ({
			id: product.id,
			name: product.name,
			priceLabel: product.priceLabel,
			category: product.category,
			communityName: product.communityName,
			imageUrl:
				product.imagePath === null
					? null
					: buildPublicImageUrl(PUBLIC_SUPABASE_URL, product.imagePath)
		}));

		return {
			products: productSummaries
		};
	} catch (loadError) {
		if (loadError instanceof ProductRepositoryError) {
			throw error(500, 'We could not load the marketplace right now. Please try again shortly.');
		}

		throw loadError;
	}
};

/**
 * Steward product management server load.
 */
import { fail, error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { buildPublicImageUrl } from '#lib/domain/public-image.js';
import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { deleteProduct, getStewardProducts, ProductRepositoryError } from '#lib/server/repositories/product-repository.js';
import { isProductUuid } from '#lib/domain/product-validation.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';
import type { ProductSummary } from '#lib/features/marketplace/marketplace.types.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the signed-in steward's own community products for management.
 *
 * The scope comes from the trusted profile, never from route or form input;
 * a non-steward or scopeless profile is redirected or shown an error.
 *
 * @param event - SvelteKit server load event.
 * @returns The steward's products with approval state for management.
 * @throws Redirect for unauthenticated requests and HttpError 403/500 otherwise.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can manage products.');
	}

	let products;

	try {
		products = await getStewardProducts(event.locals.supabase, profile);
	} catch (loadError) {
		if (loadError instanceof ProductRepositoryError) {
			throw error(500, 'We could not load your products right now. Please try again shortly.');
		}

		throw loadError;
	}

	return {
		communityName: products[0]?.communityName ?? null,
		products: products.map((product) => ({
			id: product.id,
			name: product.name,
			priceLabel: product.priceLabel,
			category: product.category,
			communityName: product.communityName,
			imageUrl:
				product.imagePath === null
					? null
					: buildPublicImageUrl(PUBLIC_SUPABASE_URL, product.imagePath),
			approvalStatus: product.approvalStatus,
			pendingEditStatus: product.pendingEditStatus
		}))
	};
};

export type StewardProduct = {
	id: string;
	name: string;
	priceLabel: string;
	category: string;
	communityName: string;
	imageUrl: string | null;
	approvalStatus: 'pending' | 'approved' | 'rejected';
	pendingEditStatus: 'pending' | null;
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Deletes one of the steward's own community products.
 */
export const actions: Actions = {
	delete: async (event) => {
		const { profile } = await requireSession(event);
		const formData = await event.request.formData();
		const productIdValue = formData.get('productId');

		if (typeof productIdValue !== 'string' || !isProductUuid(productIdValue)) {
			return fail(400, { message: 'This product request is invalid.' });
		}

		try {
			await deleteProduct(event.locals.supabase, productIdValue, profile);
		} catch (deleteError) {
			if (deleteError instanceof ProductRepositoryError) {
				return fail(deleteError.message.includes('cannot manage') ? 403 : 400, {
					message: deleteError.message
				});
			}

			throw deleteError;
		}

		return { success: true };
	}
};

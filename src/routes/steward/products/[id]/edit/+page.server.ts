/**
 * Steward edit-product server load and edit action.
 */
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { validateProductInput, ProductValidationError } from '#lib/domain/product-validation.js';
import {
	getProductById,
	ProductRepositoryError,
	requireProductManagementScope,
	updateProduct
} from '#lib/server/repositories/product-repository.js';
import { ProductImageValidationError, uploadProductImage } from '#lib/server/product-image.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the steward's own product for the edit page.
 *
 * A product belonging to another community is rejected here so no editable
 * management page is ever exposed, even when requested directly by URL.
 *
 * @param event - SvelteKit server load event with the route product ID.
 * @returns The product values for the edit form.
 * @throws HttpError 403 for non-stewards or cross-community products,
 * HttpError 404 for unknown products, and HttpError 500 on query failure.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can edit products.');
	}

	let product;

	try {
		product = await getProductById(event.locals.supabase, event.params.id);
	} catch (loadError) {
		if (loadError instanceof ProductRepositoryError) {
			throw error(500, 'We could not load this product right now. Please try again shortly.');
		}

		throw loadError;
	}

	if (!product) {
		throw error(404, 'This product does not exist.');
	}

	try {
		requireProductManagementScope(profile, product.communityId);
	} catch {
		throw error(403, 'You cannot edit products for another community.');
	}

	return {
		product: {
			id: product.id,
			name: product.name,
			description: product.description,
			communityStory: product.communityStory,
			category: product.category,
			priceLabel: product.priceLabel,
			imagePath: product.imagePath,
			approvalStatus: product.approvalStatus,
			pendingEditStatus: product.pendingEditStatus
		}
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Saves an edit to the steward's own community product.
 */
export const actions: Actions = {
	edit: async (event) => {
		const { profile } = await requireSession(event);

		if (!isSteward(profile) || profile.communityId === null) {
			return fail(403, { message: 'Only a community steward can edit products.' });
		}

		const formData = await event.request.formData();
		const productIdValue = formData.get('productId');

		if (typeof productIdValue !== 'string') {
			return fail(400, { message: 'This product request is invalid.', errors: [] });
		}

		let input;
		try {
			input = validateProductInput(formData, profile.communityId);
		} catch (validationError) {
			if (validationError instanceof ProductValidationError) {
				return fail(400, {
					message: undefined,
					errors: [{ field: validationError.field, message: validationError.message }],
					values: readFormValues(formData)
				});
			}

			throw validationError;
		}

		// A newly uploaded file replaces the stored image; otherwise the hidden
		// imagePath field keeps the current image unchanged.
		const uploadedFile = formData.get('image');
		let imagePath = input.imagePath;

		if (uploadedFile instanceof File && uploadedFile.size > 0) {
			try {
				imagePath = await uploadProductImage(
					event.locals.supabase,
					uploadedFile,
					profile.communityId
				);
			} catch (uploadError) {
				if (
					uploadError instanceof ProductImageValidationError ||
					uploadError instanceof Error
				) {
					return fail(400, {
						message: uploadError.message,
						errors: [],
						values: readFormValues(formData)
					});
				}

				throw uploadError;
			}
		}

		try {
			await updateProduct(event.locals.supabase, productIdValue, profile, {
				...input,
				imagePath
			});
		} catch (updateError) {
			if (updateError instanceof ProductRepositoryError) {
				const status = updateError.message.includes('cannot manage') ? 403 : 400;

				return fail(status, {
					message: updateError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw updateError;
		}

		return { success: true };
	}
};

function readFormValues(formData: FormData) {
	return {
		name: String(formData.get('name') ?? ''),
		description: String(formData.get('description') ?? ''),
		communityStory: String(formData.get('communityStory') ?? ''),
		category: String(formData.get('category') ?? ''),
		priceLabel: String(formData.get('priceLabel') ?? '')
	};
}

/**
 * Steward new-product server load and create action.
 */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

import { validateProductInput, ProductValidationError } from '#lib/domain/product-validation.js';
import {
	createProduct,
	ProductRepositoryError
} from '#lib/server/repositories/product-repository.js';
import { ProductImageValidationError, uploadProductImage } from '#lib/server/product-image.js';
import { requireSession } from '#lib/server/protected-action.js';
import { isSteward } from '#lib/domain/permissions.js';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Guards the new-product page for stewards with a linked community.
 *
 * @param event - SvelteKit server load event.
 * @returns Empty page data; the gate is the purpose of this load.
 * @throws HttpError 403 for non-steward profiles.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (!isSteward(profile) || profile.communityId === null) {
		throw error(403, 'Only a community steward can add products.');
	}

	return {};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Creates a pending product for the steward's linked community.
 */
export const actions: Actions = {
	create: async (event) => {
		const { profile } = await requireSession(event);

		if (!isSteward(profile) || profile.communityId === null) {
			return fail(403, { message: 'Only a community steward can add products.' });
		}

		const formData = await event.request.formData();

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

		// The community-scoped Storage policies are the upload boundary; the
		// helper only adds the file type and size checks.
		let imagePath: string | null;
		try {
			imagePath = await uploadProductImage(
				event.locals.supabase,
				formData.get('image'),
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

		try {
			await createProduct(event.locals.supabase, { ...input, imagePath });
		} catch (createError) {
			if (createError instanceof ProductRepositoryError) {
				return fail(400, {
					message: createError.message,
					errors: [],
					values: readFormValues(formData)
				});
			}

			throw createError;
		}

		throw redirect(303, '/steward/products?created=1');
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

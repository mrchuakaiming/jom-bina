/**
 * Server load and actions for admin product reviews.
 */
import { error, fail } from '@sveltejs/kit';

import { getPendingProductReviews, reviewPendingProduct } from '#lib/server/repositories/product-repository.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads products awaiting admin review.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'admin') {
		throw error(403, 'Only admin accounts can access this page.');
	}

	const pendingProducts = await getPendingProductReviews(event.locals.supabase);

	return { pendingProducts };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'admin') {
			return fail(403, { ok: false, message: 'Only admins can review products.' });
		}

		const formData = await event.request.formData();
		const productId = String(formData.get('productId') ?? '').trim();
		const decision = String(formData.get('decision') ?? '').trim();
		const reviewComment = String(formData.get('reviewComment') ?? '').trim();

		if (!productId || (decision !== 'approved' && decision !== 'rejected')) {
			return fail(400, { ok: false, message: 'Invalid review request.' });
		}

		const result = await reviewPendingProduct(
			event.locals.supabase,
			profile,
			productId,
			decision,
			reviewComment
		);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

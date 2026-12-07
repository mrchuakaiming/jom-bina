/**
 * Server load and actions for admin steward application reviews.
 */
import { error, fail } from '@sveltejs/kit';

import {
	loadPendingStewardApplications,
	reviewStewardApplication,
} from '#lib/server/steward-applications.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads pending steward applications for admin review.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'admin') {
		throw error(403, 'Only admin accounts can access this page.');
	}

	const pendingApplications = await loadPendingStewardApplications(event.locals.supabase);

	return { pendingApplications };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async (event) => {
		const { profile } = await requireSession(event);

		if (profile.role !== 'admin') {
			return fail(403, { ok: false, message: 'Only admins can review applications.' });
		}

		const formData = await event.request.formData();
		const applicationId = String(formData.get('applicationId') ?? '').trim();
		const decision = String(formData.get('decision') ?? '').trim();
		const reviewComment = String(formData.get('reviewComment') ?? '').trim();

		if (!applicationId || (decision !== 'approved' && decision !== 'rejected')) {
			return fail(400, { ok: false, message: 'Invalid review request.' });
		}

		const result = await reviewStewardApplication(
			event.locals.supabase,
			profile,
			applicationId,
			decision,
			reviewComment,
		);

		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

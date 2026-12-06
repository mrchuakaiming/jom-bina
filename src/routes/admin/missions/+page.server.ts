/**
 * Server load and actions for admin mission approvals.
 */
import { error, fail } from '@sveltejs/kit';

import { loadPendingMissions, reviewMission } from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads pending missions for admin review.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'admin') {
		throw error(403, 'Only admin accounts can access this page.');
	}

	const pendingMissions = await loadPendingMissions(event.locals.supabase);

	return { pendingMissions };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'admin') {
			return fail(403, { ok: false, message: 'Only admins can review missions.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();
		const decision = String(formData.get('decision') ?? '').trim();
		const reviewComment = String(formData.get('reviewComment') ?? '').trim();

		if (!missionId || (decision !== 'approved' && decision !== 'rejected')) {
			return fail(400, { ok: false, message: 'Invalid review request.' });
		}

		const result = await reviewMission(event.locals.supabase, profile, missionId, decision, reviewComment);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

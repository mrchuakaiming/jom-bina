/**
 * Server load and actions for steward mission creation.
 */
import { error, fail } from '@sveltejs/kit';

import { createMissionForSteward, loadStewardMissions } from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Allows only steward accounts to access mission creation and shows their missions.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'steward') {
		throw error(403, 'Only steward accounts can access this page.');
	}

	const missions = await loadStewardMissions(event.locals.supabase, profile);
	return { missions };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'steward') {
			return fail(403, { ok: false, message: 'Only stewards can create missions.' });
		}

		const formData = await event.request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const completionCriteria = String(formData.get('completionCriteria') ?? '').trim();
		const stampLabel = String(formData.get('stampLabel') ?? '').trim();

		if (!title || !description || !completionCriteria || !stampLabel) {
			return fail(400, {
				ok: false,
				message: 'Please fill in all mission fields.',
			});
		}

		const result = await createMissionForSteward(event.locals.supabase, profile, {
			title,
			description,
			completionCriteria,
			stampLabel,
		});

		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

/**
 * Server load and actions for steward mission creation.
 */
import { error, fail } from '@sveltejs/kit';

import { createMissionForSteward, MISSION_TYPES, MISSION_TYPE_LABELS } from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Allows only steward accounts to access mission creation.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'steward') {
		throw error(403, 'Only steward accounts can access this page.');
	}

	return {
		missionTypes: MISSION_TYPES.map((missionType) => ({
			value: missionType,
			label: MISSION_TYPE_LABELS[missionType],
		})),
	};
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
		const missionType = String(formData.get('missionType') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const completionCriteria = String(formData.get('completionCriteria') ?? '').trim();
		const stampLabel = String(formData.get('stampLabel') ?? '').trim();

		if (!title || !missionType || !description || !completionCriteria || !stampLabel) {
			return fail(400, {
				ok: false,
				message: 'Please fill in all mission fields.',
			});
		}

		if (!MISSION_TYPES.includes(missionType as (typeof MISSION_TYPES)[number])) {
			return fail(400, {
				ok: false,
				message: 'Please choose a mission type from the list.',
			});
		}

		const result = await createMissionForSteward(event.locals.supabase, profile, {
			title,
			missionType: missionType as (typeof MISSION_TYPES)[number],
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

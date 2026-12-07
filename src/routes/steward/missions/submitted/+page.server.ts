/**
 * Server load and actions for steward submitted missions.
 */
import { error, fail } from '@sveltejs/kit';

import {
	loadStewardMissions,
	MISSION_TYPES,
	MISSION_TYPE_LABELS,
	submitMissionSuggestion,
} from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Allows only steward accounts to view their community's missions, review
 * feedback, and suggestion status.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'steward') {
		throw error(403, 'Only steward accounts can access this page.');
	}

	let missions;
	try {
		missions = await loadStewardMissions(event.locals.supabase, profile);
	} catch {
		throw error(500, 'We could not load your submitted missions right now. Please try again.');
	}

	return {
		missions,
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
	suggest: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'steward') {
			return fail(403, { ok: false, message: 'Only stewards can suggest mission changes.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();
		const kind = String(formData.get('kind') ?? '').trim();
		const title = String(formData.get('title') ?? '').trim();
		const missionType = String(formData.get('missionType') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const completionCriteria = String(formData.get('completionCriteria') ?? '').trim();
		const stampLabel = String(formData.get('stampLabel') ?? '').trim();

		if (!missionId || (kind !== 'edit' && kind !== 'delete')) {
			return fail(400, { ok: false, message: 'Invalid suggestion request.' });
		}

		if (kind === 'edit' && (!title || !missionType || !description || !completionCriteria || !stampLabel)) {
			return fail(400, { ok: false, message: 'Please fill in all mission fields.' });
		}

		const result = await submitMissionSuggestion(event.locals.supabase, profile, missionId, {
			kind,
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

/**
 * Server load and actions for the passport missions page.
 */
import { fail } from '@sveltejs/kit';

import {
	loadPassportMissions,
	resetMissionProgress,
	startMission,
} from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads approved missions with the signed-in account's progress states.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	// Only user and steward accounts have a personal learning passport.
	if (profile.role !== 'user' && profile.role !== 'steward') {
		return { hasPersonalPassport: false as const, missions: [] };
	}

	const missions = await loadPassportMissions(event.locals.supabase, profile);

	return { hasPersonalPassport: true as const, missions };
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	start: async (event) => {
		const { profile } = await requireSession(event);

		if (profile.role !== 'user' && profile.role !== 'steward') {
			return fail(403, { ok: false, message: 'Only user and steward accounts track missions.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();

		if (!missionId) {
			return fail(400, { ok: false, message: 'Invalid mission request.' });
		}

		const result = await startMission(event.locals.supabase, profile, missionId);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
	reset: async (event) => {
		const { profile } = await requireSession(event);

		if (profile.role !== 'user' && profile.role !== 'steward') {
			return fail(403, { ok: false, message: 'Only user and steward accounts track missions.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();

		if (!missionId) {
			return fail(400, { ok: false, message: 'Invalid mission request.' });
		}

		const result = await resetMissionProgress(event.locals.supabase, profile, missionId);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

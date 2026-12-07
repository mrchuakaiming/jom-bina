/**
 * Server load and actions for steward stamp awarding.
 */
import { error, fail } from '@sveltejs/kit';

import {
	awardStampByQrToken,
	loadStewardAwardableMissions,
} from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads the steward's own community's approved missions for stamp awarding.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'steward') {
		throw error(403, 'Only steward accounts can access this page.');
	}

	let missions;
	try {
		missions = await loadStewardAwardableMissions(event.locals.supabase, profile);
	} catch {
		throw error(500, 'We could not load missions right now. Please try again.');
	}

	const awardTokenPrefill = event.url.searchParams.get('awardToken')?.trim() ?? '';

	return {
		missions,
		awardTokenPrefill,
		communityName: missions[0]?.communityName ?? null,
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	default: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'steward') {
			return fail(403, { ok: false, message: 'Only stewards can award stamps.' });
		}

		const formData = await event.request.formData();
		const qrToken = String(formData.get('qrToken') ?? '').trim();
		const missionId = String(formData.get('missionId') ?? '').trim();

		if (!qrToken || !missionId) {
			return fail(400, {
				ok: false,
				message: 'Enter a passport token and select a mission.',
			});
		}

		const result = await awardStampByQrToken(event.locals.supabase, profile.id, qrToken, missionId);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

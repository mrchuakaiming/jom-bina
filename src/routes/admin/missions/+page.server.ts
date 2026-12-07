/**
 * Server load and actions for admin mission management.
 */
import { error, fail } from '@sveltejs/kit';

import {
	deleteMissionAsAdmin,
	loadAdminMissions,
	MISSION_TYPES,
	MISSION_TYPE_LABELS,
	reviewMission,
	reviewMissionSuggestion,
	updateMissionAsAdmin,
} from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads every mission in any verification status for admin management.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	if (profile.role !== 'admin') {
		throw error(403, 'Only admin accounts can access this page.');
	}

	const missions = await loadAdminMissions(event.locals.supabase);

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
	review: async (event) => {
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

		const result = await reviewMission(
			event.locals.supabase,
			profile,
			missionId,
			decision,
			reviewComment,
		);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},

	edit: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'admin') {
			return fail(403, { ok: false, message: 'Only admins can edit missions.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();
		const title = String(formData.get('title') ?? '').trim();
		const missionType = String(formData.get('missionType') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const completionCriteria = String(formData.get('completionCriteria') ?? '').trim();
		const stampLabel = String(formData.get('stampLabel') ?? '').trim();

		if (!missionId || !title || !missionType || !description || !completionCriteria || !stampLabel) {
			return fail(400, { ok: false, message: 'Please fill in all mission fields.' });
		}

		if (!MISSION_TYPES.includes(missionType as (typeof MISSION_TYPES)[number])) {
			return fail(400, { ok: false, message: 'Please choose a mission type from the list.' });
		}

		const result = await updateMissionAsAdmin(event.locals.supabase, profile, missionId, {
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

	delete: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'admin') {
			return fail(403, { ok: false, message: 'Only admins can delete missions.' });
		}

		const missionId = event.url.searchParams.get('id')?.trim() ?? '';

		if (!missionId) {
			return fail(400, { ok: false, message: 'Invalid delete request.' });
		}

		const result = await deleteMissionAsAdmin(event.locals.supabase, profile, missionId);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},

	reviewSuggestion: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'admin') {
			return fail(403, { ok: false, message: 'Only admins can review mission suggestions.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();
		const decision = String(formData.get('decision') ?? '').trim();
		const rejectionReason = String(formData.get('rejectionReason') ?? '').trim();

		if (!missionId || (decision !== 'approved' && decision !== 'rejected')) {
			return fail(400, { ok: false, message: 'Invalid suggestion review request.' });
		}

		const result = await reviewMissionSuggestion(
			event.locals.supabase,
			profile,
			missionId,
			decision,
			rejectionReason,
		);
		if (!result.ok) {
			return fail(400, result);
		}

		return result;
	},
};

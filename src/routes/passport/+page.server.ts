/**
 * Server load and actions for the learning passport page.
 */
import { error, fail } from '@sveltejs/kit';
import QRCode from 'qrcode';

import {
	awardStampByQrToken,
	createMissionForSteward,
	loadPassportData,
	loadPendingMissions,
	reviewMission,
} from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { Actions, PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEPLOYED_SITE_URL = 'https://jom-bina-warisan.vercel.app';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads passport data and role-specific mission management data.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	const isNgoAccount = profile.role === 'ngo';
	const isSteward = profile.role === 'steward';
	const isAdmin = profile.role === 'admin';

	let passport = null;
	let passportQrDataUrl: string | null = null;
	if (!isNgoAccount) {
		try {
			passport = await loadPassportData(event.locals.supabase, profile);
		} catch {
			throw error(500, 'We could not load your learning passport right now. Please try again.');
		}

		const awardUrl = new URL('/passport', DEPLOYED_SITE_URL);
		awardUrl.searchParams.set('awardToken', passport.qrToken);
		passportQrDataUrl = await QRCode.toDataURL(awardUrl.toString(), {
			margin: 1,
			width: 220,
		});
	}

	const pendingMissions = isAdmin ? await loadPendingMissions(event.locals.supabase) : [];
	const awardTokenPrefill = event.url.searchParams.get('awardToken')?.trim() ?? '';

	return {
		passport,
		passportQrDataUrl,
		awardTokenPrefill,
		isNgoAccount,
		isSteward,
		isAdmin,
		pendingMissions,
	};
};

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

export const actions: Actions = {
	createMission: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'steward') {
			return fail(403, { action: 'createMission', ok: false, message: 'Only stewards can create missions.' });
		}

		const formData = await event.request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const completionCriteria = String(formData.get('completionCriteria') ?? '').trim();
		const stampLabel = String(formData.get('stampLabel') ?? '').trim();

		if (!title || !description || !completionCriteria || !stampLabel) {
			return fail(400, {
				action: 'createMission',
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
			return fail(400, { action: 'createMission', ...result });
		}

		return { action: 'createMission', ...result };
	},

	awardStamp: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'steward') {
			return fail(403, { action: 'awardStamp', ok: false, message: 'Only stewards can award stamps.' });
		}

		const formData = await event.request.formData();
		const qrToken = String(formData.get('qrToken') ?? '').trim();
		const missionId = String(formData.get('missionId') ?? '').trim();

		if (!qrToken || !missionId) {
			return fail(400, {
				action: 'awardStamp',
				ok: false,
				message: 'Enter a passport token and select a mission.',
			});
		}

		const result = await awardStampByQrToken(event.locals.supabase, profile.id, qrToken, missionId);
		if (!result.ok) {
			return fail(400, { action: 'awardStamp', ...result });
		}

		return { action: 'awardStamp', ...result };
	},

	reviewMission: async (event) => {
		const { profile } = await requireSession(event);
		if (profile.role !== 'admin') {
			return fail(403, { action: 'reviewMission', ok: false, message: 'Only admins can review missions.' });
		}

		const formData = await event.request.formData();
		const missionId = String(formData.get('missionId') ?? '').trim();
		const decision = String(formData.get('decision') ?? '').trim();

		if (!missionId || (decision !== 'approved' && decision !== 'rejected')) {
			return fail(400, { action: 'reviewMission', ok: false, message: 'Invalid review request.' });
		}

		const result = await reviewMission(event.locals.supabase, profile.id, missionId, decision);
		if (!result.ok) {
			return fail(400, { action: 'reviewMission', ...result });
		}

		return { action: 'reviewMission', ...result };
	},
};

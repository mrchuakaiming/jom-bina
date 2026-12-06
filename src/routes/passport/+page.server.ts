/**
 * Server load for the learning passport page.
 */
import { error } from '@sveltejs/kit';
import QRCode from 'qrcode';

import { loadPassportData } from '#lib/server/passport.js';
import { requireSession } from '#lib/server/protected-action.js';
import type { PageServerLoad } from './$types';

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEPLOYED_SITE_URL = 'https://jom-bina-warisan.vercel.app';

/* -------------------------------------------------------------------------- */
/* Load                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Loads passport QR and progress data for signed-in user and steward accounts.
 */
export const load: PageServerLoad = async (event) => {
	const { profile } = await requireSession(event);

	// Only user and steward accounts have a personal learning passport.
	const hasPersonalPassport = profile.role === 'user' || profile.role === 'steward';

	let passport = null;
	let passportQrDataUrl: string | null = null;
	if (hasPersonalPassport) {
		try {
			passport = await loadPassportData(event.locals.supabase, profile);
		} catch {
			throw error(500, 'We could not load your learning passport right now. Please try again.');
		}

		const awardUrl = new URL('/steward/award-stamp', DEPLOYED_SITE_URL);
		awardUrl.searchParams.set('awardToken', passport.qrToken);
		passportQrDataUrl = await QRCode.toDataURL(awardUrl.toString(), {
			margin: 1,
			width: 220,
		});

		// The missions list lives on its own page; only counts stay here.
		passport = {
			qrToken: passport.qrToken,
			missions: [],
			earnedCount: passport.earnedCount,
			totalCount: passport.totalCount,
		};
	}

	return {
		passport,
		passportQrDataUrl,
		hasPersonalPassport,
	};
};

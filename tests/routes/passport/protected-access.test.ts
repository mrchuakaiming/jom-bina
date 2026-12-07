/**
 * Tests for the protected-action gate on passport, missions, and award pages.
 */
import { describe, expect, it, vi } from 'vitest';

import { load as passportLoad } from '../../../src/routes/passport/+page.server';
import { load as missionsLoad } from '../../../src/routes/passport/missions/+page.server';
import { load as awardStampLoad } from '../../../src/routes/steward/award-stamp/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
const loadPassportDataMock = vi.fn();
const loadStewardMissionsMock = vi.fn();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));
vi.mock('#lib/server/passport.js', () => ({
	loadPassportData: (...args: unknown[]) => loadPassportDataMock(...args),
	loadStewardAwardableMissions: (...args: unknown[]) => loadStewardMissionsMock(...args)
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const USER_PROFILE: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

const STEWARD_PROFILE: UserProfile = {
	id: '20000000-0000-4000-8000-000000000002',
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000001',
	organisationId: null
};

function createLoadEvent({
	profile,
	url = 'http://localhost/passport'
}: {
	profile: UserProfile | null;
	url?: string;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		request: new Request(url),
		url: new URL(url),
		locals: {
			safeGetSession: vi
				.fn()
				.mockResolvedValue(
					profile
						? { session: { user: { id: profile.id } }, user: { id: profile.id } }
						: { session: null, user: null }
				),
			supabase: {}
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('passport protected routes', () => {
	it('redirects an unsigned-in visitor from /passport to sign-in', async () => {
		await expect(passportLoad(createLoadEvent({ profile: null }) as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?redirectTo=%2Fpassport'
		});
	});

	it('redirects an unsigned-in visitor from /passport/missions to sign-in', async () => {
		const event = createLoadEvent({ profile: null, url: 'http://localhost/passport/missions' });

		await expect(missionsLoad(event as never)).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?redirectTo=%2Fpassport%2Fmissions'
		});
	});

	it('redirects an unsigned-in scanner from award-stamp to sign-in, keeping the scanned token', async () => {
		const url =
			'http://localhost/steward/award-stamp?awardToken=11111111-1111-4111-8111-111111111111';

		await expect(awardStampLoad(createLoadEvent({ profile: null, url }) as never)).rejects.toMatchObject(
			{
				status: 303,
				location:
					'/auth/sign-in?redirectTo=%2Fsteward%2Faward-stamp%3FawardToken%3D11111111-1111-4111-8111-111111111111'
			}
		);
	});

	it('returns the scanned token to a signed-in steward on the award page', async () => {
		loadStewardMissionsMock.mockResolvedValue([]);
		const url =
			'http://localhost/steward/award-stamp?awardToken=11111111-1111-4111-8111-111111111111';

		const result = (await awardStampLoad(
			createLoadEvent({ profile: STEWARD_PROFILE, url }) as never
		)) as { awardTokenPrefill: string };

		expect(result.awardTokenPrefill).toBe('11111111-1111-4111-8111-111111111111');
	});

	it('keeps a signed-in user on the passport page', async () => {
		loadPassportDataMock.mockResolvedValue({
			qrToken: 'qr-token-123',
			missions: [],
			earnedCount: 0,
			totalCount: 0
		});

		const result = (await passportLoad(
			createLoadEvent({ profile: USER_PROFILE }) as never
		)) as { hasPersonalPassport: boolean };

		expect(result.hasPersonalPassport).toBe(true);
	});
});

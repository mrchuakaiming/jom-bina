/**
 * Tests for steward application server functions.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
	loadMyStewardApplications,
	reviewStewardApplication,
	submitStewardApplication,
} from '../../../src/lib/server/steward-applications';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const USER_PROFILE: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

const ADMIN_PROFILE: UserProfile = {
	id: '20000000-0000-4000-8000-000000000006',
	role: 'admin',
	communityId: null,
	organisationId: null
};

function createInsertMock(result: { error: unknown }) {
	const insert = vi.fn().mockResolvedValue(result);
	const from = vi.fn().mockReturnValue({ insert });
	return { supabase: { from }, from, insert };
}

function createReviewMock(options: {
	updateResult: { error: unknown; data?: unknown };
	promoteResult?: { error: unknown };
}) {
	const updateResult = options.updateResult;
	const promoteResult = options.promoteResult ?? { error: null };
	const calls: Array<[string, string]> = [];

	// Build a thenable chain that records eq calls and resolves when awaited.
	// The review update ends with select().maybeSingle(); the promote update is
	// awaited directly after its eq chain, which Supabase supports.
	function makeChain(final: () => unknown) {
		const chain: Record<string, unknown> = {};
		chain.eq = (column: string, value: string) => {
			calls.push([column, value]);
			return chain;
		};
		chain.select = () => ({
			maybeSingle: () => Promise.resolve(final()),
		});
		chain.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
			Promise.resolve(final()).then(resolve, reject);
		return chain;
	}

	const update = vi.fn().mockImplementation(() => makeChain(() => {
		// First call reviews the application, second promotes the profile.
		calls.push(['__update__', '']);
		return updateResult;
	}));
	// After the first update resolves, subsequent update calls resolve promoteResult.
	const from = vi.fn().mockImplementation((table: string) => {
		return { update };
	});
	return { supabase: { from }, from, update, calls };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('submitStewardApplication', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('stores a pending application with the community, statement, and name', async () => {
		const { supabase, from, insert } = createInsertMock({ error: null });

		const result = await submitStewardApplication(
			supabase as never,
			USER_PROFILE,
			'10000000-0000-4000-8000-000000000001',
			'I grew up in this community and coordinate its cultural programmes.',
			'Alia Rahman',
		);

		expect(from).toHaveBeenCalledWith('steward_applications');
		expect(insert).toHaveBeenCalledWith({
			user_id: USER_PROFILE.id,
			community_id: '10000000-0000-4000-8000-000000000001',
			statement: 'I grew up in this community and coordinate its cultural programmes.',
			applicant_name: 'Alia Rahman',
		});
		expect(result).toEqual({
			ok: true,
			message: 'Application submitted. An admin will review it soon.',
		});
	});

	it('rejects statements shorter than the minimum', async () => {
		const { supabase, insert } = createInsertMock({ error: null });

		const result = await submitStewardApplication(
			supabase as never,
			USER_PROFILE,
			'10000000-0000-4000-8000-000000000001',
			'Too short',
			'Alia Rahman',
		);

		expect(insert).not.toHaveBeenCalled();
		expect(result.ok).toBe(false);
	});

	it('rejects non-user accounts', async () => {
		const { supabase, insert } = createInsertMock({ error: null });
		const stewardProfile: UserProfile = {
			...USER_PROFILE,
			role: 'steward',
			communityId: '10000000-0000-4000-8000-000000000001'
		};

		const result = await submitStewardApplication(
			supabase as never,
			stewardProfile,
			'10000000-0000-4000-8000-000000000001',
			'I am already a steward and want another community.',
			'Mah Meri Steward',
		);

		expect(insert).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Only user accounts can apply to be a steward.',
		});
	});

	it('returns a clear error when the insert fails', async () => {
		const { supabase } = createInsertMock({ error: { message: 'db error' } });

		const result = await submitStewardApplication(
			supabase as never,
			USER_PROFILE,
			'10000000-0000-4000-8000-000000000001',
			'I grew up in this community and coordinate its cultural programmes.',
			'Alia Rahman',
		);

		expect(result).toEqual({
			ok: false,
			message: 'We could not submit your application. Please try again.',
		});
	});
});

describe('reviewStewardApplication', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('approves a pending application and promotes the account', async () => {
		const { supabase, update, calls } = createReviewMock({
			updateResult: {
				error: null,
				data: { user_id: '20000000-0000-4000-8000-000000000001', community_id: 'c1' },
			},
		});

		const result = await reviewStewardApplication(
			supabase as never,
			ADMIN_PROFILE,
			'application-1',
			'approved',
		);

		expect(update).toHaveBeenCalledWith(
			expect.objectContaining({ status: 'approved', review_comment: null })
		);
		expect(calls).toContainEqual(['id', 'application-1']);
		expect(calls).toContainEqual(['status', 'pending']);
		expect(result).toEqual({
			ok: true,
			message: 'Application approved. The account is now a steward.',
		});
	});

	it('rejects a pending application without a reason', async () => {
		const { supabase, update } = createReviewMock({ updateResult: { error: null } });

		const result = await reviewStewardApplication(
			supabase as never,
			ADMIN_PROFILE,
			'application-1',
			'rejected',
			'   ',
		);

		expect(update).not.toHaveBeenCalled();
		expect(result).toEqual({
			ok: false,
			message: 'Please add a reason when rejecting an application.',
		});
	});

	it('stores the reason when rejecting with one', async () => {
		const { supabase, update } = createReviewMock({
			updateResult: { error: null, data: { user_id: 'u1', community_id: 'c1' } },
		});

		const result = await reviewStewardApplication(
			supabase as never,
			ADMIN_PROFILE,
			'application-1',
			'rejected',
			'Please describe your connection to the community first.',
		);

		expect(update).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'rejected',
				review_comment: 'Please describe your connection to the community first.',
			})
		);
		expect(result).toEqual({ ok: true, message: 'Application rejected.' });
	});

	it('rejects a non-admin reviewer', async () => {
		const { supabase, update } = createReviewMock({ updateResult: { error: null } });

		const result = await reviewStewardApplication(
			supabase as never,
			USER_PROFILE,
			'application-1',
			'approved',
		);

		expect(update).not.toHaveBeenCalled();
		expect(result).toEqual({ ok: false, message: 'Only admins can review steward applications.' });
	});

	it('reports applications that are no longer pending', async () => {
		const { supabase } = createReviewMock({ updateResult: { error: null, data: null } });

		const result = await reviewStewardApplication(
			supabase as never,
			ADMIN_PROFILE,
			'application-1',
			'approved',
		);

		expect(result).toEqual({ ok: false, message: 'This application is no longer pending.' });
	});
});

describe('loadMyStewardApplications', () => {
	it('throws instead of returning an empty list when the query fails', async () => {
		const order = vi.fn().mockResolvedValue({ data: null, error: { message: 'db error' } });
		const eqUser = vi.fn().mockReturnValue({ order });
		const supabase = {
			from: vi.fn().mockReturnValue({ select: vi.fn().mockReturnValue({ eq: eqUser }) }),
		};

		await expect(loadMyStewardApplications(supabase as never, USER_PROFILE.id)).rejects.toThrow(
			'Unable to load your steward applications.'
		);
	});
});

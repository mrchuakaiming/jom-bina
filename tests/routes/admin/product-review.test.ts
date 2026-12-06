/**
 * Tests for the admin product review actions.
 */
import { describe, expect, it, vi } from 'vitest';

import { actions } from '../../../src/routes/admin/products/+page.server';
import { requireSession, type AuthenticatedContext } from '../../../src/lib/server/protected-action';
import { reviewPendingProduct } from '../../../src/lib/server/repositories/product-repository';
import type { UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const requireSessionMock = vi.fn<() => Promise<AuthenticatedContext>>();
vi.mock('../../../src/lib/server/protected-action', () => ({
	requireSession: (...args: unknown[]) => requireSessionMock(...args)
}));

vi.mock('../../../src/lib/server/repositories/product-repository', () => ({
	getPendingProductReviews: vi.fn(),
	reviewPendingProduct: vi.fn().mockResolvedValue({ ok: true, message: 'Product approved and published.' })
}));

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const PRODUCT_ID = '40000000-0000-4000-8000-000000000009';
const ADMIN_ID = '20000000-0000-4000-8000-000000000006';

const adminProfile: UserProfile = {
	id: ADMIN_ID,
	role: 'admin',
	communityId: null,
	organisationId: null
};

const regularUserProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

function createReviewEvent({
	profile,
	body
}: {
	profile: UserProfile | null;
	body?: Record<string, string>;
}) {
	requireSessionMock.mockReset();

	if (profile) {
		requireSessionMock.mockResolvedValue({
			userId: profile.id,
			profile
		});
	} else {
		requireSessionMock.mockRejectedValue(Object.assign(new Error('redirect'), { status: 303 }));
	}
	const url = new URL('http://localhost/admin/products');

	const formData = new FormData();
	for (const [key, value] of Object.entries(
		body ?? { productId: PRODUCT_ID, decision: 'approved' }
	)) {
		formData.set(key, value);
	}

	return {
		params: {},
		request: new Request(url, { method: 'POST', body: formData }),
		url,
		locals: {
			supabase: { from: vi.fn() }
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('admin product review action', () => {
	it('approves a pending product through the repository', async () => {
		const event = createReviewEvent({ profile: adminProfile });

		const result = await actions.default(event as never);

		expect(result).toEqual({ ok: true, message: 'Product approved and published.' });
		expect(vi.mocked(reviewPendingProduct)).toHaveBeenCalledWith(
			event.locals.supabase,
			adminProfile,
			PRODUCT_ID,
			'approved',
			''
		);
	});

	it('rejects a non-admin review attempt', async () => {
		const event = createReviewEvent({ profile: regularUserProfile });

		const result = (await actions.default(event as never)) as { status: number };

		expect(result.status).toBe(403);
		expect(reviewPendingProduct).not.toHaveBeenCalled();
	});

	it('rejects an unauthenticated review attempt', async () => {
		const event = createReviewEvent({ profile: null });

		await expect(actions.default(event as never)).rejects.toMatchObject({ status: 303 });
	});

	it('fails with 400 when the product ID is missing', async () => {
		const event = createReviewEvent({ profile: adminProfile, body: { decision: 'approved' } });

		const result = (await actions.default(event as never)) as { status: number };

		expect(result.status).toBe(400);
	});

	it('fails with 400 when the decision is not approved or rejected', async () => {
		const event = createReviewEvent({
			profile: adminProfile,
			body: { productId: PRODUCT_ID, decision: 'maybe' }
		});

		const result = (await actions.default(event as never)) as { status: number };

		expect(result.status).toBe(400);
	});
});

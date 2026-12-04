/**
 * Reusable protected-action gate for server loads and form actions.
 *
 * Actions that must never run without authentication (passport, stamps,
 * donation joins, steward, NGO, and admin operations) call {@link requireSession}
 * first. It redirects unauthenticated requests to the sign-in page with a safe
 * return URL and guarantees no mutation code runs afterwards.
 */
import { redirect, type RequestEvent } from '@sveltejs/kit';

import { buildSignInRedirect } from './redirect';
import type { UserProfile } from './user-profile';
import { ensureUserProfile } from './user-profile';

/**
 * Result of passing the protected-action gate.
 */
export type AuthenticatedContext = {
	userId: string;
	profile: UserProfile;
};

/**
 * Requires an authenticated, profile-bearing user or redirects to sign-in.
 *
 * The user ID comes from the validated session, never from request input.
 * The profile is bootstrapped idempotently on first login with the default
 * `user` role. When the profile cannot be created or loaded, the request is
 * redirected to sign-in rather than executing the protected action.
 *
 * @param event - SvelteKit request event with the cookie-aware Supabase client.
 * @returns The authenticated user ID and their trusted profile.
 * @throws Redirect to `/auth/sign-in` when unauthenticated or profileless.
 */
export async function requireSession(event: RequestEvent): Promise<AuthenticatedContext> {
	const { session, user } = await event.locals.safeGetSession();

	if (!session || !user) {
		throw redirect(303, buildSignInRedirect(event.url.pathname, event.url.search));
	}

	const profile = await ensureUserProfile(event.locals.supabase, user.id);

	if (!profile) {
		throw redirect(303, buildSignInRedirect(event.url.pathname, event.url.search));
	}

	return { userId: user.id, profile };
}

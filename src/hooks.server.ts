<<<<<<< Updated upstream
/**
 * Server hooks that attach a request-scoped Supabase client and safe session lookup.
 */
import { redirect, type RequestEvent } from '@sveltejs/kit';
import { createClient } from './lib/supabase/server';

/* -------------------------------------------------------------------------- */
/* Handle                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Creates the Supabase client for the request and exposes a validated session helper.
 */
export const handle = async ({
	event,
	resolve
}: {
	event: RequestEvent;
	resolve: (
		event: RequestEvent,
		opts?: { filterSerializedResponseHeaders?: (name: string) => boolean }
	) => Response | Promise<Response>;
}): Promise<Response> => {
	event.locals.supabase = createClient(event.cookies);

	event.locals.safeGetSession = async () => {
		const {
			data: { session }
		} = await event.locals.supabase.auth.getSession();

		if (!session) {
			return { session: null, user: null };
		}

		const {
			data: { user },
			error
		} = await event.locals.supabase.auth.getUser();

		if (error || !user) {
			return { session: null, user: null };
		}

		return { session, user };
	};

	/* ------------------------------------------------------------------------ */
	/* Auth gate                                                                */
	/* ------------------------------------------------------------------------ */

	const { session } = await event.locals.safeGetSession();
	const pathname = event.url.pathname;
	const isAuthRoute = pathname.startsWith('/auth');
	const isInternalAsset = pathname.startsWith('/_app') || pathname === '/favicon.png';

	if (!session && !isAuthRoute && !isInternalAsset) {
		const redirectTo = encodeURIComponent(`${pathname}${event.url.search}`);
		throw redirect(303, `/auth/sign-in?redirectTo=${redirectTo}`);
	}

	if (session && (pathname === '/auth/sign-in' || pathname === '/auth/register')) {
		throw redirect(303, '/');
	}

	return resolve(event, {
		filterSerializedResponseHeaders(name) {
			return name === 'content-range' || name === 'x-supabase-api-version';
		}
	});
};
=======
import type { Handle } from '@sveltejs/kit/hooks';
import { createClient } from './lib/supabase/server';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = createClient(event.cookies);

	return resolve(event, {
		filterSerializedResponseHeaders(name) {
			return name === 'content-range' || name === 'x-supabase-api-version';
		}
	});
};
>>>>>>> Stashed changes

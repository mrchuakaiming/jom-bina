/**
 * Shared return-URL validation for authentication redirects.
 */

const DEFAULT_REDIRECT_PATH = '/';

/**
 * Returns a safe in-app redirect path, falling back to the home page.
 *
 * Rejects empty values, values without a leading slash, and protocol-relative
 * URLs so authentication can never redirect to an external site.
 *
 * @param value - Raw redirect value from a query parameter or form field.
 * @returns A relative path starting with a single slash.
 */
export function getSafeRedirectPath(value: string | null | undefined): string {
	if (!value || !value.startsWith('/') || value.startsWith('//')) {
		return DEFAULT_REDIRECT_PATH;
	}

	return value;
}

/**
 * Builds the sign-in URL that preserves the originally requested destination.
 *
 * @param pathname - The path the unauthenticated user requested.
 * @param search - Optional query string of the original request.
 * @returns A relative sign-in URL with an encoded `redirectTo` parameter.
 */
export function buildSignInRedirect(pathname: string, search = ''): string {
	const redirectTo = encodeURIComponent(`${pathname}${search}`);

	return `/auth/sign-in?redirectTo=${redirectTo}`;
}

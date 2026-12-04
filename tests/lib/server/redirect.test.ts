/**
 * Tests for the shared return-URL validation helpers.
 */
import { describe, expect, it } from 'vitest';

import {
  buildSignInRedirect,
  getSafeRedirectPath,
} from '../../../src/lib/server/redirect';

describe('getSafeRedirectPath', () => {
  it('keeps a relative in-app path', () => {
    expect(getSafeRedirectPath('/passport')).toBe('/passport');
  });

  it('keeps a relative path with a query string', () => {
    expect(getSafeRedirectPath('/activities?id=1')).toBe('/activities?id=1');
  });

  it('falls back to the home page for an empty value', () => {
    expect(getSafeRedirectPath(null)).toBe('/');
    expect(getSafeRedirectPath('')).toBe('/');
  });

  it('falls back to the home page for an external URL', () => {
    expect(getSafeRedirectPath('https://evil.example.com')).toBe('/');
  });

  it('falls back to the home page for a protocol-relative URL', () => {
    expect(getSafeRedirectPath('//evil.example.com')).toBe('/');
  });

  it('falls back to the home page for a value without a leading slash', () => {
    expect(getSafeRedirectPath('passport')).toBe('/');
  });
});

describe('buildSignInRedirect', () => {
  it('encodes the original destination into the sign-in URL', () => {
    expect(buildSignInRedirect('/passport', '?tab=qr')).toBe(
      `/auth/sign-in?redirectTo=${encodeURIComponent('/passport?tab=qr')}`,
    );
  });

  it('uses only the path when there is no query string', () => {
    expect(buildSignInRedirect('/activities')).toBe(
      `/auth/sign-in?redirectTo=${encodeURIComponent('/activities')}`,
    );
  });
});

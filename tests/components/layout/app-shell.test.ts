/**
 * Tests for the shared AppShell layout component.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';

import AppShell from '../../../src/lib/components/layout/AppShell.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('AppShell', () => {
	it('renders the header, navigation, content area, and footer', () => {
		const children = createRawSnippet(() => ({
			render: () => '<p>Page content</p>',
		}));

		render(AppShell, { props: { children } });

		expect(screen.getByRole('banner')).toBeTruthy();
		expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy();
		expect(screen.getByRole('main')).toBeTruthy();
		expect(screen.getByRole('contentinfo')).toBeTruthy();
		expect(screen.getByText('Page content')).toBeTruthy();
	});

	it('shows the main navigation links and sign-out only when signed in', () => {
		const children = createRawSnippet(() => ({
			render: () => '<p>Page content</p>',
		}));

		render(AppShell, { props: { children, isSignedIn: true, role: 'user' } });

		expect(screen.getByRole('link', { name: 'Communities' }).getAttribute('href')).toBe(
			'/communities',
		);
		expect(screen.getByRole('link', { name: 'Calendar' }).getAttribute('href')).toBe('/calendar');
		expect(screen.getByRole('link', { name: 'Passport' }).getAttribute('href')).toBe('/passport');
		expect(screen.getByRole('link', { name: 'Marketplace' }).getAttribute('href')).toBe(
			'/marketplace',
		);
		expect(screen.getByRole('link', { name: 'Donation Drives' }).getAttribute('href')).toBe(
			'/activities',
		);
		expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
	});

	it('hides navigation links when the user is not signed in', () => {
		const children = createRawSnippet(() => ({
			render: () => '<p>Page content</p>',
		}));

		render(AppShell, { props: { children, isSignedIn: false } });

		expect(screen.queryByRole('link', { name: 'Communities' })).toBeNull();
		expect(screen.queryByRole('link', { name: 'Register' })).toBeNull();
		expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
	});

	it('shows the steward dashboard link for a signed-in steward', () => {
		const children = createRawSnippet(() => ({
			render: () => '<p>Page content</p>',
		}));

		render(AppShell, { props: { children, isSignedIn: true, role: 'steward' } });

		expect(screen.getByRole('link', { name: 'Passport' }).getAttribute('href')).toBe('/passport');
		expect(screen.getByRole('link', { name: 'Steward Dashboard' }).getAttribute('href')).toBe(
			'/steward',
		);
	});

	it('hides the passport link for admin and NGO accounts and shows admin dashboard for admins', () => {
		const children = createRawSnippet(() => ({
			render: () => '<p>Page content</p>',
		}));

		const { rerender } = render(AppShell, { props: { children, isSignedIn: true, role: 'admin' } });

		expect(screen.queryByRole('link', { name: 'Passport' })).toBeNull();
		expect(screen.getByRole('link', { name: 'Admin Dashboard' }).getAttribute('href')).toBe('/admin');

		rerender({ children, isSignedIn: true, role: 'ngo' });

		expect(screen.queryByRole('link', { name: 'Passport' })).toBeNull();
		expect(screen.queryByRole('link', { name: 'Admin Dashboard' })).toBeNull();
	});
});

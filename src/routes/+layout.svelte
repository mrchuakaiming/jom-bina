<script lang="ts">
	/**
	 * Root layout that loads shared styles and wraps every page in the app shell.
	 */
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import AppShell from '#lib/components/layout/AppShell.svelte';
	import { isSteward } from '#lib/domain/permissions.js';
	import type { LayoutProps } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	let { children, data }: LayoutProps = $props();

	/* -------------------------------------------------------------------------- */
	/* Derived UI state                                                           */
	/* -------------------------------------------------------------------------- */

	// The role comes from the server-loaded trusted profile, never from the
	// browser, so the steward link hides itself correctly on the client too.
	const isSignedIn = $derived(Boolean(data.session));
	const isStewardProfile = $derived(isSteward(data.profile));
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Warisan</title>
</svelte:head>

<AppShell isSignedIn={isSignedIn} isSteward={isStewardProfile}>
	{@render children()}
</AppShell>

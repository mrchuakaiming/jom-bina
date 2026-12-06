<script lang="ts">
	/**
	 * Root layout that loads shared styles and wraps every page in the app shell.
	 */
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import AppShell from '#lib/components/layout/AppShell.svelte';
	import type { LayoutProps } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	let { children, data }: LayoutProps = $props();

	/* -------------------------------------------------------------------------- */
	/* Derived UI state                                                           */
	/* -------------------------------------------------------------------------- */

	// The session flag comes from the server-loaded validated session, never
	// from the browser, so navigation hides itself correctly on the client too.
	const isSignedIn = $derived(Boolean(data.session));
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Warisan</title>
</svelte:head>

<AppShell isSignedIn={isSignedIn}>
	{@render children()}
</AppShell>

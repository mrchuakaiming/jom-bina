<<<<<<< Updated upstream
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
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Warisan</title>
</svelte:head>

<AppShell isSignedIn={Boolean(data.session)}>
	{@render children()}
</AppShell>
=======
<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
>>>>>>> Stashed changes

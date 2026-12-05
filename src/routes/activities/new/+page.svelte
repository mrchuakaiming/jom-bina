<!--
  @file NGO page for creating a donation drive for its own organisation.
-->

<script lang="ts">
	import type { PageProps } from './$types';
	import DriveForm from '#lib/components/drives/DriveForm.svelte';

	let { data, form }: PageProps = $props();
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | New donation drive</title>
</svelte:head>

<DriveForm
	heading="New donation drive"
	communities={data.communities}
	errors={form?.errors ?? null}
	error={form?.error ?? null}
	submitLabel="Submit for verification"
	formAction="?/create"
/>

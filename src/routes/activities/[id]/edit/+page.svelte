<!--
  @file NGO page for editing its own donation drive.
-->

<script lang="ts">
	import type { PageProps } from './$types';
	import DriveForm from '#lib/components/drives/DriveForm.svelte';

	let { data, form }: PageProps = $props();

	const driveValues = $derived({
		communityId: data.drive.communityId,
		title: data.drive.title,
		summary: data.drive.summary,
		goal: data.drive.goal,
		impactExplanation: data.drive.impactExplanation,
		joiningInstructions: data.drive.joiningInstructions,
		eventDate: data.drive.eventDate,
		location: data.drive.location
	});
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Edit donation drive</title>
</svelte:head>

<DriveForm
	heading="Edit donation drive"
	communities={data.communities}
	drive={driveValues}
	errors={form?.errors ?? null}
	error={form?.error ?? null}
	submitLabel="Save and send for verification"
	formAction="?/update"
/>

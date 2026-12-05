<!--
  @file Donation drives listing page.
-->

<script lang="ts">
	import type { PageProps } from './$types';
	import DriveCard from '#lib/components/drives/DriveCard.svelte';
	import type { DonationDrive } from '#lib/server/activities.js';

	interface Props {
		data: PageProps['data'];
		form?: unknown;
	}

	let { data }: Props = $props();

	const canManage = $derived(
		data.profile?.role === 'ngo' && data.profile.organisationId !== null
	);
	const canVerify = $derived(data.profile?.role === 'admin');
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Donation Drives</title>
</svelte:head>

<section aria-labelledby="activities-title">
	<h1 id="activities-title">Donation Drives</h1>
	<p>
		Community-led initiatives organised by verified NGO organisations. This is a demo; no money is
		collected through this website.
	</p>

	{#if canManage}
		<p><a href="/activities/new">New donation drive</a></p>
	{/if}

	{#if canVerify}
		<p><a href="/activities/verify">Verify pending donation drives</a></p>
	{/if}

	{#if data.drives.length === 0}
		<p class="activities-empty">
			There are no published donation drives right now. Please check back later.
		</p>
	{:else}
		<ul class="activities-list">
			{#each data.drives as drive (drive.id)}
				<li>
					<DriveCard drive={drive satisfies DonationDrive} />
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.activities-empty {
		padding: 1.5rem;
		background: var(--color-surface);
		border: 1px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
	}

	.activities-list {
		list-style: none;
		margin: 1.5rem 0 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}
</style>

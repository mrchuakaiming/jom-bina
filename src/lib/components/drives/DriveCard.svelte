<!--
  @file Card summarising a single donation drive in the listing page.
-->

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { DonationDrive } from '#lib/server/activities.js';

	interface Props {
		drive: DonationDrive;
		/** Optional status badge rendered above the card title. */
		badge?: Snippet;
		/** Optional action controls (e.g. admin delete) rendered after the summary. */
		actions?: Snippet;
	}

	let { drive, badge, actions }: Props = $props();

	const isOnline = $derived(drive.eventDate === null && drive.location === null);
</script>

<!-- UI --------------------------------------------------------------------- -->
<article class="drive-card">
	{@render badge?.()}
	<h2 class="drive-card__title">
		<a class="drive-card__link" href={`/activities/${drive.id}`}>{drive.title}</a>
	</h2>
	<p class="drive-card__meta">
		Organised by {drive.organisationName ?? 'an unlisted organisation'} ·
		Community: {drive.communityName ?? 'unlisted'}
	</p>
	<p class="drive-card__meta">
		{#if drive.eventDate}
			<time datetime={drive.eventDate}>{drive.eventDate}</time>
		{:else}
			Date to be confirmed
		{/if}
		·
		{#if drive.location}
			{drive.location}
		{:else if isOnline}
			Online participation
		{:else}
			Location to be confirmed
		{/if}
	</p>
	<p class="drive-card__summary">{drive.summary}</p>
	{@render actions?.()}
</article>

<style>
	.drive-card {
		padding: 1.25rem 1.5rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
	}

	.drive-card__title {
		margin: 0 0 0.25rem;
		font-size: 1.125rem;
	}

	.drive-card__link {
		text-decoration: none;
	}

	.drive-card__link:hover,
	.drive-card__link:focus-visible {
		text-decoration: underline;
	}

	.drive-card__meta {
		margin: 0;
		font-size: 0.9rem;
		color: var(--color-muted);
	}

	.drive-card__summary {
		margin: 0.75rem 0 0;
	}
</style>

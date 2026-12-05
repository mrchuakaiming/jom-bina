<!--
  @file Donation drive detail page with join/withdraw participation controls.
-->

<script lang="ts">
	import type { PageProps } from './$types';

	interface Props {
		data: PageProps['data'];
		form: PageProps['form'];
	}

	let { data, form }: Props = $props();

	const isOnline = $derived(data.drive.eventDate === null && data.drive.location === null);
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | {data.drive.title}</title>
</svelte:head>

<article aria-labelledby="drive-title">
	<p><a href="/activities">Back to Donation Drives</a></p>
	<h1 id="drive-title">{data.drive.title}</h1>
	<p class="drive-detail__meta">
		Organised by {data.drive.organisationName ?? 'an unlisted organisation'} ·
		Community: {data.drive.communityName ?? 'unlisted'}
	</p>
	<p class="drive-detail__meta">
		{#if data.drive.eventDate}
			<time datetime={data.drive.eventDate}>{data.drive.eventDate}</time>
		{:else}
			Date to be confirmed
		{/if}
		·
		{#if data.drive.location}
			{data.drive.location}
		{:else if isOnline}
			Online participation — join from anywhere; instructions below.
		{:else}
			Location to be confirmed
		{/if}
	</p>

	<section aria-labelledby="drive-goal-title">
		<h2 id="drive-goal-title">Goal</h2>
		<p>{data.drive.goal}</p>
	</section>

	<section aria-labelledby="drive-impact-title">
		<h2 id="drive-impact-title">How your participation helps</h2>
		<p>{data.drive.impactExplanation}</p>
	</section>

	<section aria-labelledby="drive-joining-title">
		<h2 id="drive-joining-title">How to join</h2>
		<p>{data.drive.joiningInstructions}</p>
	</section>

	<section aria-label="Participation" class="drive-detail__participation">
		{#if form?.joinError}
			<p class="drive-detail__message drive-detail__message--error" role="alert">
				{form.joinError}
			</p>
		{:else if form?.withdrawError}
			<p class="drive-detail__message drive-detail__message--error" role="alert">
				{form.withdrawError}
			</p>
		{:else if form?.joinSuccess}
			<p class="drive-detail__message" role="status">You have joined this donation drive.</p>
		{:else if form?.withdrawSuccess}
			<p class="drive-detail__message" role="status">
				You have withdrawn from this donation drive.
			</p>
		{/if}

		{#if data.hasJoined}
			<form method="POST" action="?/withdraw">
				<button class="drive-detail__button drive-detail__button--joined" type="submit">
					Joined — withdraw
				</button>
			</form>
		{:else}
			<form method="POST" action="?/join">
				<button class="drive-detail__button" type="submit">Join</button>
			</form>
		{/if}
	</section>
</article>

<style>
	.drive-detail__meta {
		color: var(--color-muted);
	}

	.drive-detail__participation {
		margin-top: 2rem;
		padding: 1.25rem 1.5rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.drive-detail__message {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.drive-detail__message--error {
		background: #fef2f2;
		border-color: #fecaca;
	}

	.drive-detail__button {
		padding: 0.75rem 1.25rem;
		border: 0;
		border-radius: 0.5rem;
		background: var(--color-accent-strong);
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.drive-detail__button:hover {
		background: var(--color-accent);
	}

	.drive-detail__button--joined {
		background: #6b7280;
	}

	.drive-detail__button--joined:hover {
		background: #4b5563;
	}
</style>

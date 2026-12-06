<!--
  @file Festival detail view showing one festival's full information.
-->
<script lang="ts">
	import type { FestivalDetail } from '../festival-calendar.types';

	interface Props {
		festival: FestivalDetail;
	}

	let { festival }: Props = $props();

	// The image is optional: when the URL exists but the file cannot be
	// displayed, the image element is removed so the page shows the text
	// information without a broken-image error.
	let isImageBroken = $state(false);

	// Reset the broken-image state when a different festival is shown.
	$effect(() => {
		void festival.id;
		isImageBroken = false;
	});

	const shouldShowImage = $derived(festival.imageUrl !== null && !isImageBroken);
</script>

<article class="festival-detail" aria-labelledby="festival-title">
	<header class="festival-detail__header">
		<h1 id="festival-title">{festival.name}</h1>
		<p class="festival-detail__meta">Celebrated by {festival.communityName}</p>
		{#if festival.dateOrSeasonLabel !== null}
			<p class="festival-detail__date-or-season">
				{#if festival.imageUrl === null || isImageBroken}
					<!-- keep the label the only element on its line when no image -->
				{/if}
				{festival.dateOrSeasonLabel}
			</p>
		{/if}
	</header>

	{#if shouldShowImage}
		<img
			class="festival-detail__image"
			src={festival.imageUrl}
			alt={festival.name}
			onerror={() => (isImageBroken = true)}
		/>
	{:else if festival.imageUrl !== null}
		<div
			class="festival-detail__image festival-detail__image--placeholder"
			role="img"
			aria-label="No image available for {festival.name}"
		>
			<span aria-hidden="true">Image unavailable</span>
		</div>
	{/if}

	<section class="festival-detail__section" aria-labelledby="festival-description-title">
		<h2 id="festival-description-title">About this festival</h2>
		<p>{festival.description}</p>
	</section>

	<section class="festival-detail__section" aria-labelledby="festival-celebration-title">
		<h2 id="festival-celebration-title">How it is celebrated</h2>
		<p>{festival.howItIsCelebrated}</p>
	</section>
</article>

<style>
	.festival-detail {
		max-width: 48rem;
	}

	.festival-detail__header {
		margin-bottom: 1.5rem;
	}

	.festival-detail__header h1 {
		margin: 0 0 0.5rem;
	}

	.festival-detail__meta {
		margin: 0 0 0.25rem;
		color: var(--color-muted);
	}

	.festival-detail__date-or-season {
		margin: 0;
		font-weight: 700;
		color: var(--color-accent-strong);
	}

	.festival-detail__image {
		width: 100%;
		max-height: 24rem;
		object-fit: cover;
		border-radius: var(--radius);
		margin-bottom: 1.5rem;
	}

	.festival-detail__image--placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 12rem;
		background: #efe7d8;
		color: var(--color-muted);
	}

	.festival-detail__section {
		margin-bottom: 1.5rem;
	}

	.festival-detail__section h2 {
		margin: 0 0 0.5rem;
	}

	.festival-detail__section p {
		margin: 0;
	}
</style>

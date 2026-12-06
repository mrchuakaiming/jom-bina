<!--
  @file Festival detail page showing one festival's full information.
-->
<script lang="ts">
	import type { PageData } from './$types';

	import FestivalDetail from '#lib/features/festival-calendar/components/FestivalDetail.svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
</script>

<svelte:head>
	<title>{data.festival.name} | Warisan</title>
</svelte:head>

<section class="festival-page" aria-labelledby="festival-title">
	<p class="festival-page__back">
		<a href="/calendar">Back to the festival calendar</a>
	</p>

	<FestivalDetail festival={data.festival} />
</section>

<style>
	.festival-page {
		max-width: var(--max-width);
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
	}

	.festival-page__back {
		margin-bottom: 1rem;
	}
</style>

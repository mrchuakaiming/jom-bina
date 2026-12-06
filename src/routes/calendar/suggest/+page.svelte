<!--
  @file Page where a signed-in user suggests a new festival.
-->
<script lang="ts">
	import type { ActionData, PageData } from './$types';

	import SuggestionForm from '#lib/features/festival-calendar/components/SuggestionForm.svelte';

	interface Props {
		data: PageData;
		form: ActionData | null;
	}

	let { data, form }: Props = $props();
</script>

<svelte:head>
	<title>Suggest a festival | Warisan</title>
</svelte:head>

<section class="suggestion-page" aria-labelledby="suggestion-page-title">
	<h1 id="suggestion-page-title" class="suggestion-page__title">Suggest a festival</h1>
	<p class="suggestion-page__back">
		<a href="/calendar">Back to the festival calendar</a>
	</p>

	{#if form?.suggestionSuccess}
		<p class="suggestion-page__success" role="status">{form.suggestionSuccess}</p>
		<p class="suggestion-page__again">
			<a href="/calendar/suggest">Suggest another festival</a>
		</p>
	{:else}
		<SuggestionForm
			title="Suggest a new festival"
			actionName="new"
			communities={data.communities}
			{form}
		/>
	{/if}
</section>

<style>
	.suggestion-page {
		max-width: var(--max-width);
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
	}

	.suggestion-page__title {
		/* The form component renders its own heading; hide the page-level
		   duplicate visually while keeping it for screen-reader users. */
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.suggestion-page__back {
		margin-bottom: 1rem;
	}

	.suggestion-page__success {
		padding: 0.875rem 1rem;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: var(--radius);
		color: #166534;
	}

	.suggestion-page__again {
		margin-top: 1rem;
	}
</style>

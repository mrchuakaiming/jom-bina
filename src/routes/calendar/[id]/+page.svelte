<!--
  @file Festival detail page showing one festival's full information.
-->
<script lang="ts">
	import type { PageProps } from './$types';

	import FestivalDetail from '#lib/features/festival-calendar/components/FestivalDetail.svelte';
	import SuggestionForm from '#lib/features/festival-calendar/components/SuggestionForm.svelte';

	let { data, form }: PageProps = $props();

	// The edit-suggestion action is offered only to ordinary-user accounts;
	// stewards, NGO, and admin accounts manage or review content directly,
	// so the call to action is hidden for them. The role comes from the
	// server-loaded trusted profile, never from the browser.
	const isOrdinaryUser = $derived(data.profile?.role === 'user');

	// The edit-suggestion form is shown after the visitor chooses the
	// suggestion action; a completed submission replaces the call to action
	// so the page never shows two competing forms.
	let isSuggestingEdit = $state(false);
</script>

<svelte:head>
	<title>{data.festival.name} | Warisan</title>
</svelte:head>

<section class="festival-page" aria-labelledby="festival-title">
	<p class="festival-page__back">
		<a href="/calendar">Back to the festival calendar</a>
	</p>

	<FestivalDetail festival={data.festival} />

	{#if isOrdinaryUser}
		<div class="festival-page__suggest">
			{#if form?.suggestionSuccess}
				<p class="festival-page__success" role="status">{form.suggestionSuccess}</p>
			{:else if isSuggestingEdit}
				<SuggestionForm
					title="Suggest an edit"
					actionName="edit"
					targetFestival={{
						id: data.festival.id,
						name: data.festival.name,
						description: data.festival.description,
						howItIsCelebrated: data.festival.howItIsCelebrated,
						eventDate: data.festival.datedEventDate,
						season: data.festival.seasonalDescription
					}}
					{form}
				/>
			{:else}
				<button
					class="festival-page__suggest-button"
					type="button"
					onclick={() => (isSuggestingEdit = true)}
				>
					Suggest an edit to this festival
				</button>
				<p class="festival-page__suggest-hint">
					Your suggestion is reviewed by the community's steward before anything changes.
				</p>
			{/if}
		</div>
	{/if}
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

	.festival-page__suggest {
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-border);
	}

	.festival-page__suggest-button {
		padding: 0.5rem 1.25rem;
		border: 1px solid var(--color-accent-strong, #2f6f4f);
		border-radius: 0.35rem;
		background: transparent;
		color: var(--color-accent-strong, #2f6f4f);
		font-weight: 600;
		cursor: pointer;
	}

	.festival-page__suggest-hint {
		margin-top: 0.5rem;
		color: var(--color-muted);
		font-size: 0.875rem;
	}

	.festival-page__success {
		padding: 0.875rem 1rem;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: var(--radius);
		color: #166534;
	}
</style>

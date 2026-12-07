<!--
  @file Steward review queue for pending festival suggestions.
-->
<script lang="ts">
	/**
	 * Page where a steward reviews their community's pending suggestions.
	 */
	import type { PageData } from './$types';

	import type { ActionData } from './$types';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
		form: ActionData | null;
	}

	let { data, form }: Props = $props();
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Review festival suggestions | Warisan</title>
</svelte:head>

<section class="suggestion-review" aria-labelledby="suggestion-review-title">
	<h1 id="suggestion-review-title">Review festival suggestions</h1>
	<p class="suggestion-review__intro">
		Approving a suggestion adds it to the published calendar immediately. Rejecting a suggestion
		keeps the calendar unchanged.
	</p>

	{#if data.isJustReviewed}
		<p class="suggestion-review__success" role="status">
			Your review has been recorded and the calendar reflects your decision.
		</p>
	{/if}

	{#if form?.message}
		<p class="suggestion-review__error" role="alert">{form.message}</p>
	{/if}

	<p class="suggestion-review__back">
		<a href="/steward/festivals">Back to your community's festivals</a>
	</p>

	{#if data.suggestions.length === 0}
		<p class="suggestion-review__empty" role="status">
			There are no festival suggestions waiting for your review.
		</p>
	{:else}
		<ul class="suggestion-review__list" aria-label="Pending festival suggestions">
			{#each data.suggestions as suggestion (suggestion.id)}
				<li class="suggestion-review__item">
					<p class="suggestion-review__meta">
						{#if suggestion.suggestionType === 'new_festival'}
							New festival suggestion
						{:else}
							Edit suggestion for
							{#if suggestion.targetFestivalId}
								<a href="/calendar/{suggestion.targetFestivalId}">{suggestion.targetFestivalName}</a>
							{:else}
								{suggestion.targetFestivalName}
							{/if}
						{/if}
						&middot; Community: {suggestion.communityName}
					</p>

					<h2 class="suggestion-review__name">
						{suggestion.proposedName ?? 'Unchanged — keeps the current name'}
					</h2>

					<p class="suggestion-review__meta">
						{#if suggestion.dateOrSeasonLabel !== null}
							{suggestion.dateOrSeasonLabel}
						{:else}
							Date or season unavailable
						{/if}
					</p>

					<dl class="suggestion-review__fields">
						<div class="suggestion-review__field">
							<dt>Description</dt>
							<dd>
								{suggestion.proposedDescription ?? 'Unchanged — keeps the current description'}
							</dd>
						</div>
						<div class="suggestion-review__field">
							<dt>How it is celebrated</dt>
							<dd>
								{suggestion.proposedHowItIsCelebrated ?? 'Unchanged — keeps the current celebration text'}
							</dd>
						</div>
						{#if suggestion.note !== null}
							<div class="suggestion-review__field">
								<dt>Submitter's note</dt>
								<dd>{suggestion.note}</dd>
							</div>
						{/if}
					</dl>

					<div class="suggestion-review__actions">
						<form method="POST" action="?/review" class="suggestion-review__form">
							<input type="hidden" name="suggestionId" value={suggestion.id} />
							<input type="hidden" name="decision" value="approve" />
							<button class="suggestion-review__button suggestion-review__button--approve" type="submit">
								Approve
							</button>
						</form>
						<form method="POST" action="?/review" class="suggestion-review__form">
							<input type="hidden" name="suggestionId" value={suggestion.id} />
							<input type="hidden" name="decision" value="reject" />
							<button class="suggestion-review__button suggestion-review__button--reject" type="submit">
								Reject
							</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.suggestion-review {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
	}

	.suggestion-review__intro {
		margin-bottom: 1.25rem;
	}

	.suggestion-review__success {
		margin-bottom: 1.25rem;
		padding: 0.875rem 1rem;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: var(--radius);
		color: #166534;
	}

	.suggestion-review__error {
		margin-bottom: 1.25rem;
		padding: 0.875rem 1rem;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: var(--radius);
		color: #991b1b;
	}

	.suggestion-review__back {
		margin-bottom: 1.5rem;
	}

	.suggestion-review__empty {
		padding: 1rem;
		border: 1px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
	}

	.suggestion-review__list {
		display: grid;
		gap: 1.25rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.suggestion-review__item {
		padding: 1.25rem 1.5rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
	}

	.suggestion-review__meta {
		margin: 0 0 0.5rem;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.suggestion-review__name {
		margin: 0 0 0.5rem;
		font-size: 1.125rem;
	}

	.suggestion-review__fields {
		display: grid;
		gap: 0.75rem;
		margin: 0.75rem 0 0;
	}

	.suggestion-review__field dt {
		font-weight: 600;
	}

	.suggestion-review__field dd {
		margin: 0.125rem 0 0;
	}

	.suggestion-review__actions {
		display: flex;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}

	.suggestion-review__form {
		margin: 0;
	}

	.suggestion-review__button {
		padding: 0.5rem 1.25rem;
		border: 0;
		border-radius: 0.35rem;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.suggestion-review__button--approve {
		background: var(--color-accent-strong, #2f6f4f);
		color: #ffffff;
	}

	.suggestion-review__button--approve:hover {
		background: var(--color-accent, #3d8a63);
	}

	.suggestion-review__button--reject {
		background: #b91c1c;
		color: #ffffff;
	}

	.suggestion-review__button--reject:hover {
		background: #991b1b;
	}
</style>

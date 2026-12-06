<!--
  @file Steward festival management list for the steward's own community.
-->
<script lang="ts">
	/**
	 * Steward festival list showing each published calendar entry.
	 */
	import type { PageData } from './$types';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	// The festival awaiting delete confirmation, or null when no confirm
	// step is open. Deletion is irreversible, so it always asks first.
	let festivalIdPendingDelete: string | null = $state(null);
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Manage festivals | Warisan</title>
</svelte:head>

<section class="steward-festivals" aria-labelledby="steward-festivals-title">
	<h1 id="steward-festivals-title">Your community's festivals</h1>
	<p class="steward-festivals__intro">
		Saved festivals and changes appear in the community calendar immediately.
	</p>

	{#if data.isJustCreated}
		<p class="steward-festivals__success" role="status">
			Your festival has been added and is now visible in the community calendar.
		</p>
	{/if}

	{#if data.isJustSaved}
		<p class="steward-festivals__success" role="status">
			Your changes have been saved and are visible in the community calendar immediately.
		</p>
	{/if}

	{#if data.isJustDeleted}
		<p class="steward-festivals__success" role="status">
			Your festival has been deleted and no longer appears in the community calendar.
		</p>
	{/if}

	<p class="steward-festivals__add">
		<a class="steward-festivals__add-link" href="/steward/festivals/new">Add a festival</a>
		<a class="steward-festivals__review-link" href="/steward/festivals/suggestions">
			Review suggestions
		</a>
	</p>

	{#if data.festivals.length === 0}
		<p class="steward-festivals__empty" role="status">
			Your community has no festivals yet. Choose "Add a festival" to create the first one.
		</p>
	{:else}
		<ul class="steward-festivals__list" aria-label="Your community festivals">
			{#each data.festivals as festival (festival.id)}
				<li class="steward-festivals__item">
					<div class="steward-festivals__details">
						<h2 class="steward-festivals__name">{festival.name}</h2>
						<p class="steward-festivals__meta">
							{#if festival.dateOrSeasonLabel !== null}
								{festival.dateOrSeasonLabel}
							{:else}
								Date or season unavailable
							{/if}
							{#if festival.hasImage}
								&middot; Has an image
							{/if}
						</p>
					</div>
					<div class="steward-festivals__actions">
						<a href="/steward/festivals/{festival.id}/edit">Edit</a>
						{#if festivalIdPendingDelete === festival.id}
							<form
								class="steward-festivals__confirm"
								method="POST"
								action="?/delete"
								aria-label="Confirm deleting {festival.name}"
							>
								<input type="hidden" name="festivalId" value={festival.id} />
								<span class="steward-festivals__confirm-text">Delete this festival?</span>
								<button class="steward-festivals__delete" type="submit">Delete</button>
								<button
									class="steward-festivals__cancel"
									type="button"
									onclick={() => (festivalIdPendingDelete = null)}
								>
									Cancel
								</button>
							</form>
						{:else}
							<button
								class="steward-festivals__delete"
								type="button"
								onclick={() => (festivalIdPendingDelete = festival.id)}
							>
								Delete
							</button>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.steward-festivals {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
	}

	.steward-festivals__intro {
		margin-bottom: 1.25rem;
	}

	.steward-festivals__success {
		margin-bottom: 1.25rem;
		padding: 0.875rem 1rem;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: var(--radius);
		color: #166534;
	}

	.steward-festivals__add {
		margin-bottom: 1.5rem;
	}

	.steward-festivals__add-link {
		display: inline-block;
		padding: 0.5rem 1.25rem;
		border-radius: 0.35rem;
		background: var(--color-accent-strong, #2f6f4f);
		color: #ffffff;
		font-weight: 600;
		text-decoration: none;
	}

	.steward-festivals__review-link {
		display: inline-block;
		margin-left: 0.75rem;
		padding: 0.5rem 1.25rem;
		border-radius: 0.35rem;
		border: 1px solid var(--color-border);
		font-weight: 600;
		text-decoration: none;
	}

	.steward-festivals__empty {
		padding: 1rem;
		border: 1px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
	}

	.steward-festivals__list {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		margin: 0;
		list-style: none;
	}

	.steward-festivals__item {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface);
	}

	.steward-festivals__name {
		margin: 0 0 0.25rem;
		font-size: 1.05rem;
	}

	.steward-festivals__meta {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.steward-festivals__actions {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.steward-festivals__confirm {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.steward-festivals__confirm-text {
		color: var(--color-muted);
		font-size: 0.875rem;
	}

	.steward-festivals__delete {
		padding: 0.5rem 1.25rem;
		border: 1px solid #b91c1c;
		border-radius: 0.35rem;
		background: transparent;
		color: #b91c1c;
		font-weight: 600;
		cursor: pointer;
	}

	.steward-festivals__cancel {
		padding: 0.5rem 1.25rem;
		border: 1px solid var(--color-border);
		border-radius: 0.35rem;
		background: transparent;
		color: var(--color-muted);
		font-weight: 600;
		cursor: pointer;
	}
</style>

<!--
  @file Marketplace listing page showing approved community products with
  category and community filters.
-->
<script lang="ts">
	/**
	 * Marketplace listing page for signed-in users.
	 */
	import type { PageData } from './$types';

	import ProductCard from '#lib/features/marketplace/components/ProductCard.svelte';
	import { isSteward } from '#lib/domain/permissions.js';
	import { createMarketplaceViewModel } from '#lib/features/marketplace/marketplace.viewmodel.svelte.js';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	// The profile comes from the trusted root layout server load, so the
	// management button shows only for profiles carrying the steward role.
	const isStewardProfile = $derived(isSteward(data.profile));

	/* ------------------------------------------------------------------------ */
	/* View model                                                               */
	/* ------------------------------------------------------------------------ */

	// The catalogue comes from the server load and does not change while the
	// page is open, so the ViewModel works on the loaded snapshot.
	// svelte-ignore state_referenced_locally
	const marketplace = createMarketplaceViewModel(data.products);
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Marketplace</title>
</svelte:head>

<section class="marketplace-page" aria-labelledby="marketplace-title">
	<div class="marketplace-page__heading-row">
		<h1 id="marketplace-title">Marketplace</h1>
		{#if isStewardProfile}
			<a class="marketplace-page__manage-link" href="/steward/products">Manage products</a>
		{/if}
	</div>
	<p class="marketplace-page__intro">
		Browse crafts and products shared by participating communities.
	</p>
	<p class="marketplace-page__demo-note" role="note">
		This marketplace is a demo. Nothing here is for sale and no payments are taken.
	</p>

	<form class="marketplace-page__filters" aria-label="Product filters">
		<div class="marketplace-page__filter-field">
			<label class="marketplace-page__filter-label" for="category-filter">Category</label>
			<select
				class="marketplace-page__filter-select"
				id="category-filter"
				bind:value={marketplace.categoryFilter}
			>
				<option value="">All categories</option>
				{#each marketplace.categories as category (category)}
					<option value={category}>{category}</option>
				{/each}
			</select>
		</div>

		<div class="marketplace-page__filter-field">
			<label class="marketplace-page__filter-label" for="community-filter">Community</label>
			<select
				class="marketplace-page__filter-select"
				id="community-filter"
				bind:value={marketplace.communityFilter}
			>
				<option value="">All communities</option>
				{#each marketplace.communities as community (community)}
					<option value={community}>{community}</option>
				{/each}
			</select>
		</div>

		<button
			class="marketplace-page__clear-button"
			type="button"
			disabled={!marketplace.hasActiveFilters}
			onclick={() => marketplace.clearFilters()}
		>
			Clear filters
		</button>
	</form>

	{#if marketplace.filteredProducts.length === 0}
		<p class="marketplace-page__empty" role="status">
			{#if marketplace.hasActiveFilters}
				No products match the selected filters. Try clearing the filters.
			{:else}
				No products are available in the marketplace yet. Please check back soon.
			{/if}
		</p>
	{:else}
		<ul class="marketplace-page__grid" aria-label="Marketplace products">
			{#each marketplace.filteredProducts as product (product.id)}
				<li class="marketplace-page__item">
					<a class="marketplace-page__card-link" href="/marketplace/{product.id}">
						<ProductCard {product} />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.marketplace-page__heading-row {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
	}

	.marketplace-page__manage-link {
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: var(--color-surface);
		color: var(--color-accent-strong);
		font: inherit;
		font-weight: 600;
		text-decoration: none;
	}

	.marketplace-page__manage-link:hover,
	.marketplace-page__manage-link:focus-visible {
		text-decoration: underline;
	}

	.marketplace-page__intro {
		max-width: 40rem;
	}

	.marketplace-page__demo-note {
		padding: 0.5rem 0.875rem;
		background: #fff7ed;
		border: 1px solid #fed7aa;
		border-radius: var(--radius);
		color: #7c2d12;
		max-width: 40rem;
	}

	.marketplace-page__filters {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: end;
		margin: 1.5rem 0 2rem;
	}

	.marketplace-page__filter-field {
		display: grid;
		gap: 0.25rem;
	}

	.marketplace-page__filter-label {
		font-weight: 600;
	}

	.marketplace-page__filter-select {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: var(--color-surface);
		font: inherit;
		color: inherit;
		min-width: 12rem;
	}

	.marketplace-page__clear-button {
		padding: 0.5rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: 0.5rem;
		background: var(--color-surface);
		color: var(--color-accent-strong);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.marketplace-page__clear-button:disabled {
		color: var(--color-muted);
		cursor: default;
	}

	.marketplace-page__empty {
		padding: 2rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
		text-align: center;
	}

	.marketplace-page__grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: 1.5rem;
		padding: 0;
		margin: 0;
		list-style: none;
	}

	.marketplace-page__item {
		display: flex;
	}

	.marketplace-page__card-link {
		display: block;
		flex: 1;
		text-decoration: none;
		color: inherit;
	}

	.marketplace-page__item :global(.product-card) {
		flex: 1;
		height: 100%;
	}
</style>

<!--
  @file Marketplace listing page showing approved community products.
-->
<script lang="ts">
	/**
	 * Marketplace listing page for signed-in users.
	 */
	import type { PageData } from './$types';

	import ProductCard from '#lib/features/marketplace/components/ProductCard.svelte';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Marketplace</title>
</svelte:head>

<section class="marketplace-page" aria-labelledby="marketplace-title">
	<h1 id="marketplace-title">Marketplace</h1>
	<p class="marketplace-page__intro">
		Browse crafts and products shared by participating communities.
	</p>
	<p class="marketplace-page__demo-note" role="note">
		This marketplace is a demo. Nothing here is for sale and no payments are taken.
	</p>

	{#if data.products.length === 0}
		<p class="marketplace-page__empty" role="status">
			No products are available in the marketplace yet. Please check back soon.
		</p>
	{:else}
		<ul class="marketplace-page__grid" aria-label="Marketplace products">
			{#each data.products as product (product.id)}
				<li class="marketplace-page__item">
					<ProductCard {product} />
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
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

	.marketplace-page__item :global(.product-card) {
		flex: 1;
	}
</style>

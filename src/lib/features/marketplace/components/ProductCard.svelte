<script lang="ts">
	/**
	 * Marketplace card presenting one product with its optional image.
	 */
	import type { ProductSummary } from '../marketplace.types';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		product: ProductSummary;
	}

	let { product }: Props = $props();
</script>

<!-- UI --------------------------------------------------------------------- -->
<article class="product-card">
	{#if product.imageUrl}
		<img
			class="product-card__image"
			src={product.imageUrl}
			alt={product.name}
			loading="lazy"
		/>
	{:else}
		<div class="product-card__image product-card__image--placeholder" role="img" aria-label="No image available for {product.name}">
			<span class="product-card__placeholder-text" aria-hidden="true">No image yet</span>
		</div>
	{/if}

	<div class="product-card__body">
		<h3 class="product-card__title">{product.name}</h3>
		<p class="product-card__price">{product.priceLabel}</p>
		<p class="product-card__meta">{product.category}</p>
		<p class="product-card__meta">
			From <span class="product-card__community">{product.communityName}</span>
		</p>
	</div>
</article>

<style>
	.product-card {
		display: flex;
		flex-direction: column;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
		overflow: hidden;
	}

	.product-card__image {
		width: 100%;
		height: 10rem;
		object-fit: cover;
		display: block;
	}

	.product-card__image--placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		background: #efe7d8;
		color: var(--color-muted);
	}

	.product-card__placeholder-text {
		font-size: 0.875rem;
	}

	.product-card__body {
		display: grid;
		gap: 0.375rem;
		padding: 1rem;
	}

	.product-card__title {
		margin: 0;
		font-size: 1.125rem;
	}

	.product-card__price {
		margin: 0;
		font-weight: 700;
		color: var(--color-accent-strong);
	}

	.product-card__meta {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.95rem;
	}

	.product-card__community {
		color: var(--color-text);
		font-weight: 600;
	}
</style>

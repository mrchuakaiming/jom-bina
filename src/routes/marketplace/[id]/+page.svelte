<!--
  @file Marketplace product detail page showing one approved product.
-->
<script lang="ts">
	/**
	 * Product detail page for signed-in users, with a demo-only purchase control.
	 */
	import type { PageData } from './$types';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	/* ------------------------------------------------------------------------ */
	/* UI state                                                                 */
	/* ------------------------------------------------------------------------ */

	let isDemoNoticeShown = $state(false);
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>{data.product?.name ?? 'Product not found'} | Warisan</title>
</svelte:head>

<section class="product-page" aria-labelledby="product-title">
	<p class="product-page__back">
		<a href="/marketplace">Back to marketplace</a>
	</p>

	{#if data.product}
		<article class="product-page__content">
			<header class="product-page__header">
				<h1 id="product-title">{data.product.name}</h1>
				<p class="product-page__price">{data.product.priceLabel}</p>
				<p class="product-page__meta">{data.product.category} · From {data.product.communityName}</p>
			</header>

			{#if data.product.imageUrl}
				<img
					class="product-page__image"
					src={data.product.imageUrl}
					alt={data.product.name}
				/>
			{:else}
				<div
					class="product-page__image product-page__image--placeholder"
					role="img"
					aria-label="No image available for {data.product.name}"
				>
					<span aria-hidden="true">No image yet</span>
				</div>
			{/if}

			<section class="product-page__section" aria-labelledby="product-description-title">
				<h2 id="product-description-title">About this product</h2>
				<p>{data.product.description}</p>
			</section>

			<section class="product-page__section" aria-labelledby="product-story-title">
				<h2 id="product-story-title">Community story</h2>
				<p>{data.product.communityStory}</p>
			</section>

			<p class="product-page__demo-note" role="note">
				This marketplace is a demo. Nothing here is for sale and no payments are taken.
			</p>

			<button
				class="product-page__purchase-button"
				type="button"
				onclick={() => (isDemoNoticeShown = true)}
			>
				Buy this product (demo)
			</button>

			{#if isDemoNoticeShown}
				<p class="product-page__purchase-notice" role="status">
					Purchasing is for demonstration only. This demo does not start checkout or collect any
					payment details.
				</p>
			{/if}
		</article>
	{:else}
		<div class="product-page__not-found">
			<h1 id="product-title">Product not found</h1>
			<p>This product is not available in the marketplace.</p>
			<a class="product-page__not-found-link" href="/marketplace">Return to the marketplace</a>
		</div>
	{/if}
</section>

<style>
	.product-page__back {
		margin-bottom: 1rem;
	}

	.product-page__content {
		max-width: 48rem;
	}

	.product-page__header {
		margin-bottom: 1.5rem;
	}

	.product-page__price {
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--color-accent-strong);
		margin: 0.5rem 0 0.25rem;
	}

	.product-page__meta {
		color: var(--color-muted);
		margin: 0;
	}

	.product-page__image {
		width: 100%;
		max-height: 24rem;
		object-fit: cover;
		border-radius: var(--radius);
		margin-bottom: 1.5rem;
	}

	.product-page__image--placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 12rem;
		background: #efe7d8;
		color: var(--color-muted);
	}

	.product-page__section {
		margin-bottom: 1.5rem;
	}

	.product-page__demo-note {
		padding: 0.5rem 0.875rem;
		background: #fff7ed;
		border: 1px solid #fed7aa;
		border-radius: var(--radius);
		color: #7c2d12;
		margin-bottom: 1.5rem;
	}

	.product-page__purchase-button {
		padding: 0.75rem 1.5rem;
		border: 0;
		border-radius: 0.5rem;
		background: var(--color-accent-strong);
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.product-page__purchase-button:hover {
		background: var(--color-accent);
	}

	.product-page__purchase-notice {
		margin-top: 1rem;
		padding: 0.875rem 1rem;
		background: #fefce8;
		border: 1px solid #fde68a;
		border-radius: var(--radius);
		color: #713f12;
	}

	.product-page__not-found {
		max-width: 32rem;
		padding: 2rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		text-align: center;
	}

	.product-page__not-found-link {
		display: inline-block;
		margin-top: 1rem;
		font-weight: 600;
	}
</style>

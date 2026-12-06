<!--
  @file Steward product management list for the steward's own community.
-->
<script lang="ts">
	/**
	 * Steward product list showing submission and edit states.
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
	/* UI data                                                                  */
	/* ------------------------------------------------------------------------ */

	const approvalLabels: Record<string, string> = {
		pending: 'Awaiting admin approval',
		approved: 'Approved and public',
		rejected: 'Rejected — you can revise and resubmit'
	};
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Manage products | Warisan</title>
</svelte:head>

<section class="steward-products" aria-labelledby="steward-products-title">
	<p class="steward-products__back"><a href="/steward">Back to Steward Dashboard</a></p>
	<h1 id="steward-products-title">
		{data.communityName ? `Products for ${data.communityName}` : 'Your products'}
	</h1>
	<p class="steward-products__intro">
		New products and edits await admin approval before they become public.
	</p>

	<p class="steward-products__add">
		<a class="steward-products__add-link" href="/steward/products/new">Add a product</a>
	</p>

	{#if data.products.length === 0}
		<p class="steward-products__empty" role="status">
			Your community has no products yet. Choose "Add a product" to create the first one.
		</p>
	{:else}
		<ul class="steward-products__list" aria-label="Your community products">
			{#each data.products as product (product.id)}
				<li class="steward-products__item">
					<div class="steward-products__details">
						<h2 class="steward-products__name">{product.name}</h2>
						<p class="steward-products__meta">
							{product.category} &middot; {product.priceLabel}
						</p>
						<p class="steward-products__status">
							{approvalLabels[product.approvalStatus] ?? product.approvalStatus}
							{#if product.pendingEditStatus === 'pending'}
								&middot; An edit is awaiting admin review
							{/if}
						</p>
					</div>
					<div class="steward-products__actions">
						<a href="/steward/products/{product.id}/edit">Edit</a>
						<form method="POST" action="?/delete">
							<input type="hidden" name="productId" value={product.id} />
							<button class="steward-products__delete" type="submit">Delete</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.steward-products__back { margin: 0; }
	.steward-products__intro {
		color: var(--color-muted);
	}

	.steward-products__add {
		margin: 1.5rem 0;
	}

	.steward-products__add-link {
		display: inline-block;
		padding: 0.625rem 1.25rem;
		background: var(--color-accent-strong);
		color: #ffffff;
		border-radius: 0.5rem;
		font-weight: 600;
		text-decoration: none;
	}

	.steward-products__add-link:hover {
		background: var(--color-accent);
	}

	.steward-products__empty {
		padding: 2rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
		text-align: center;
	}

	.steward-products__list {
		display: grid;
		gap: 1rem;
		padding: 0;
		margin: 0;
		list-style: none;
	}

	.steward-products__item {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		justify-content: space-between;
		align-items: center;
		padding: 1rem 1.25rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.steward-products__name {
		margin: 0;
		font-size: 1.125rem;
	}

	.steward-products__meta {
		margin: 0.25rem 0 0;
		color: var(--color-muted);
	}

	.steward-products__status {
		margin: 0.25rem 0 0;
		font-size: 0.95rem;
		color: var(--color-accent-strong);
		font-weight: 600;
	}

	.steward-products__actions {
		display: flex;
		gap: 1rem;
		align-items: center;
	}

	.steward-products__actions a {
		font-weight: 600;
	}

	.steward-products__actions form {
		margin: 0;
	}

	.steward-products__delete {
		padding: 0.5rem 1rem;
		border: 1px solid #fecaca;
		border-radius: 0.5rem;
		background: #fef2f2;
		color: #b91c1c;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>

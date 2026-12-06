<script lang="ts">
	/**
	 * Admin page for reviewing pending product submissions and edits.
	 */
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	const kindLabels: Record<string, string> = {
		submission: 'New product submission',
		edit: 'Edit to an approved product'
	};
</script>

<svelte:head>
	<title>Warisan | Product Approvals</title>
</svelte:head>

<section class="admin-page" aria-labelledby="product-approvals-title">
	<p class="admin-page__back"><a href="/admin">Back to Admin Dashboard</a></p>
	<h1 id="product-approvals-title">Product approvals</h1>
	<p class="admin-page__intro">Approve or reject products submitted by stewards. If you reject a product, add a reason so the steward knows what to fix. Approving an edit replaces the public values; rejecting it keeps the previously approved values.</p>

	{#if form?.message}
		<p class="admin-message" class:admin-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	{#if data.pendingProducts.length === 0}
		<p class="admin-empty">No products are waiting for review.</p>
	{:else}
		<ul class="review-list">
			{#each data.pendingProducts as product (product.id)}
				<li class="review-card">
					<p class="review-card__kind">{kindLabels[product.kind] ?? product.kind}</p>
					<p class="review-card__community">{product.communityName}</p>
					<h2 class="review-card__title">{product.name}</h2>
					<p class="review-card__description">{product.description}</p>
					<dl class="review-card__details">
						<div>
							<dt>Community story</dt>
							<dd>{product.communityStory}</dd>
						</div>
						<div>
							<dt>Category</dt>
							<dd>{product.category}</dd>
						</div>
						<div>
							<dt>Price label</dt>
							<dd>{product.priceLabel}</dd>
						</div>
					</dl>
					<form method="POST" use:enhance class="review-card__form">
						<input type="hidden" name="productId" value={product.id} />
						<label class="review-card__field">
							<span>Comment for steward (required if rejecting)</span>
							<textarea name="reviewComment" class="review-card__input" rows="3" placeholder="Explain why this product is rejected or what to improve"></textarea>
						</label>
						<div class="review-card__actions">
							<button type="submit" name="decision" value="approved" class="admin-button">Approve</button>
							<button type="submit" name="decision" value="rejected" class="admin-button admin-button--secondary">Reject</button>
						</div>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.admin-page { display: grid; gap: 1rem; }
	.admin-page__back { margin: 0; }
	.admin-page__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.admin-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.admin-message--error { background: #fef2f2; border-color: #fecaca; }
	.admin-empty { color: var(--color-muted); }
	.review-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
	.review-card { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; }
	.review-card__kind { margin: 0; font-size: 0.85rem; font-weight: 600; color: #92400e; }
	.review-card__community { margin: 0.25rem 0 0; font-size: 0.9rem; font-weight: 600; color: var(--color-accent-strong); }
	.review-card__title { margin: 0.5rem 0; }
	.review-card__description { margin: 0; color: var(--color-muted); }
	.review-card__details { margin: 1rem 0 0; display: grid; gap: 0.75rem; }
	.review-card__details dt { font-weight: 600; }
	.review-card__details dd { margin: 0.25rem 0 0; }
	.review-card__form { margin-top: 1rem; display: grid; gap: 0.75rem; }
	.review-card__field { display: grid; gap: 0.375rem; }
	.review-card__field span { font-weight: 600; font-size: 0.95rem; }
	.review-card__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.review-card__actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
	.admin-button { padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.admin-button--secondary { background: #6b7280; }
</style>

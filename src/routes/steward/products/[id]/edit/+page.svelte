<!--
  @file Steward edit-product page using the shared product form.
-->
<script lang="ts">
	/**
	 * Page where a steward edits one of their own community's products.
	 */
	import type { PageData } from './$types';

	import ProductForm from '#lib/features/marketplace/components/ProductForm.svelte';

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		data: PageData;
		form: import('./$types').ActionData | null;
	}

	let { data, form }: Props = $props();
</script>

<!-- UI --------------------------------------------------------------------- -->
<div class="steward-product-page">
	<p class="steward-product-page__back"><a href="/steward/products">Back to Manage products</a></p>

	{#if form?.success}
		<p class="edit-saved" role="status">
			Your edit has been saved and awaits admin review. The approved version stays public in the
			meantime.
		</p>
	{/if}

	<ProductForm
		title="Edit product"
		actionName="edit"
		productId={data.product.id}
		initialValues={data.product}
		{form}
		submitLabel="Save edit"
	/>
</div>

<style>
	.steward-product-page__back {
		width: min(100% - 2rem, 40rem);
		margin: 0 auto 1rem;
	}

	.edit-saved {
		max-width: 40rem;
		margin: 0 auto 1rem;
		padding: 0.875rem 1rem;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: var(--radius);
		color: #166534;
	}
</style>

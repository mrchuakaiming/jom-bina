<!--
  @file Steward new-product page using the shared product form.
-->
<script lang="ts">
	/**
	 * Page where a steward adds a product for their own community.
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
	<ProductForm
		title="Add a product"
		actionName="create"
		{form}
		submitLabel="Submit for approval"
	/>
</div>

<style>
	.steward-product-page__back { width: min(100% - 2rem, 40rem); margin: 0 auto 1rem; }
</style>

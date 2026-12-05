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
<ProductForm
	title="Add a product"
	actionName="create"
	{form}
	submitLabel="Submit for approval"
/>

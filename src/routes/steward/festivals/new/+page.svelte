<!--
  @file Steward new-festival page using the shared festival form.
-->
<script lang="ts">
	/**
	 * Page where a steward adds a festival for their own community.
	 */
	import type { PageData } from './$types';

	import FestivalForm from '#lib/features/festival-calendar/components/FestivalForm.svelte';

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
<FestivalForm
	title="Add a festival"
	actionName="create"
	{form}
	submitLabel="Publish festival"
/>

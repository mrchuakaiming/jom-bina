<!--
  @file Steward edit-festival page using the shared festival form.
-->
<script lang="ts">
	/**
	 * Page where a steward edits one of their own community's festivals.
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
	title="Edit festival"
	actionName="edit"
	festivalId={data.festival.id}
	initialValues={data.festival}
	{form}
	submitLabel="Save changes"
/>

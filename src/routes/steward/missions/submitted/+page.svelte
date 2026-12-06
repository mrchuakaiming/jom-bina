<script lang="ts">
	/**
	 * Steward page showing submitted missions and admin review feedback.
	 */
	import type { PageData } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	/* -------------------------------------------------------------------------- */
	/* Helpers                                                                    */
	/* -------------------------------------------------------------------------- */

	function statusLabel(status: 'pending' | 'approved' | 'rejected'): string {
		if (status === 'approved') return 'Approved';
		if (status === 'rejected') return 'Rejected';
		return 'Waiting for admin review';
	}
</script>

<svelte:head>
	<title>Warisan | Submitted Missions</title>
</svelte:head>

<section class="steward-page" aria-labelledby="submitted-missions-title">
	<p class="steward-page__back"><a href="/steward">Back to Steward Dashboard</a></p>
	<h1 id="submitted-missions-title">Submitted missions</h1>
	<p class="steward-page__intro">
		See the review status of missions you submitted. If a mission is rejected, read the admin comment before creating a new version.
	</p>

	{#if data.missions.length === 0}
		<p class="submitted-missions__empty">You have not submitted any missions yet.</p>
	{:else}
		<ul class="submitted-missions__list">
			{#each data.missions as mission (mission.id)}
				<li class="submitted-missions__item">
					<div class="submitted-missions__header">
						<p class="submitted-missions__title">{mission.title}</p>
						<p class="submitted-missions__status submitted-missions__status--{mission.status}">{statusLabel(mission.status)}</p>
					</div>
					{#if mission.reviewComment}
						<p class="submitted-missions__comment"><strong>Admin comment:</strong> {mission.reviewComment}</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.steward-page { display: grid; gap: 1rem; max-width: 42rem; }
	.steward-page__back { margin: 0; }
	.steward-page__intro { margin: 0; color: var(--color-muted); }
	.submitted-missions__empty { margin: 0; color: var(--color-muted); }
	.submitted-missions__list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
	.submitted-missions__item { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1rem; }
	.submitted-missions__header { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
	.submitted-missions__title { margin: 0; font-weight: 600; }
	.submitted-missions__status { margin: 0; font-size: 0.9rem; font-weight: 600; }
	.submitted-missions__status--approved { color: #166534; }
	.submitted-missions__status--rejected { color: #b91c1c; }
	.submitted-missions__status--pending { color: #92400e; }
	.submitted-missions__comment { margin: 0.75rem 0 0; padding: 0.75rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 0.5rem; color: #7c2d12; }
</style>

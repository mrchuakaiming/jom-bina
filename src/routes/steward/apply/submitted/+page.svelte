<script lang="ts">
	/**
	 * Page showing the user's submitted steward applications and their status.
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
	<title>Warisan | Your Steward Applications</title>
</svelte:head>

<section class="steward-page" aria-labelledby="submitted-applications-title">
	<p class="steward-page__back"><a href="/steward/apply">Back to Apply to be a steward</a></p>
	<h1 id="submitted-applications-title">Your applications</h1>
	<p class="steward-page__intro">
		See the review status of the applications you submitted. If an application is rejected, read
		the admin comment before submitting a new version.
	</p>

	{#if data.applications.length === 0}
		<p class="apply-status__empty">
			You have not applied yet. <a href="/steward/apply/new">Start a new application</a>.
		</p>
	{:else}
		<ul class="apply-status__list">
			{#each data.applications as application (application.id)}
				<li class="apply-status__item apply-status__item--{application.status}">
					<div class="apply-status__header">
						<p class="apply-status__community">{application.communityName}</p>
						<p class="apply-status__state apply-status__state--{application.status}">
							{statusLabel(application.status)}
						</p>
					</div>
					<p class="apply-status__statement">{application.statement}</p>
					{#if application.reviewComment}
						<p class="apply-status__comment"><strong>Admin comment:</strong> {application.reviewComment}</p>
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
	.apply-status__empty { margin: 0; color: var(--color-muted); }
	.apply-status__list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
	.apply-status__item { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1rem; }
	.apply-status__item--pending { background: #fffbeb; border-color: #fcd34d; }
	.apply-status__item--approved { background: #f0fdf4; border-color: #86efac; }
	.apply-status__item--rejected { background: #fef2f2; border-color: #fca5a5; }
	.apply-status__header { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
	.apply-status__community { margin: 0; font-weight: 600; color: var(--color-accent-strong); }
	.apply-status__state { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-muted); }
	.apply-status__state--approved { color: #166534; }
	.apply-status__state--rejected { color: #b91c1c; }
	.apply-status__state--pending { color: #92400e; }
	.apply-status__statement { margin: 0.5rem 0 0; color: var(--color-muted); }
	.apply-status__comment { margin: 0.75rem 0 0; padding: 0.75rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 0.5rem; color: #7c2d12; }
</style>

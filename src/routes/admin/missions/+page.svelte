<script lang="ts">
	/**
	 * Admin page for reviewing pending mission submissions.
	 */
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();
</script>

<svelte:head>
	<title>Warisan | Mission Approvals</title>
</svelte:head>

<section class="admin-page" aria-labelledby="mission-approvals-title">
	<p class="admin-page__back"><a href="/admin">Back to Admin Dashboard</a></p>
	<h1 id="mission-approvals-title">Mission approvals</h1>
	<p class="admin-page__intro">Approve or reject missions submitted by stewards. Only approved missions appear in the passport.</p>

	{#if form?.message}
		<p class="admin-message" class:admin-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	{#if data.pendingMissions.length === 0}
		<p class="admin-empty">No missions are waiting for review.</p>
	{:else}
		<ul class="review-list">
			{#each data.pendingMissions as mission (mission.id)}
				<li class="review-card">
					<p class="review-card__community">{mission.communityName}</p>
					<h2 class="review-card__title">{mission.title}</h2>
					<p class="review-card__description">{mission.description}</p>
					<dl class="review-card__details">
						<div>
							<dt>How to complete</dt>
							<dd>{mission.completionCriteria}</dd>
						</div>
						<div>
							<dt>Stamp</dt>
							<dd>{mission.stampLabel}</dd>
						</div>
					</dl>
					<div class="review-card__actions">
						<form method="POST" use:enhance>
							<input type="hidden" name="missionId" value={mission.id} />
							<input type="hidden" name="decision" value="approved" />
							<button type="submit" class="admin-button">Approve</button>
						</form>
						<form method="POST" use:enhance>
							<input type="hidden" name="missionId" value={mission.id} />
							<input type="hidden" name="decision" value="rejected" />
							<button type="submit" class="admin-button admin-button--secondary">Reject</button>
						</form>
					</div>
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
	.review-card__community { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-accent-strong); }
	.review-card__title { margin: 0.5rem 0; }
	.review-card__description { margin: 0; color: var(--color-muted); }
	.review-card__details { margin: 1rem 0 0; display: grid; gap: 0.75rem; }
	.review-card__details dt { font-weight: 600; }
	.review-card__details dd { margin: 0.25rem 0 0; }
	.review-card__actions { display: flex; gap: 0.75rem; margin-top: 1rem; flex-wrap: wrap; }
	.admin-button { padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.admin-button--secondary { background: #6b7280; }
</style>

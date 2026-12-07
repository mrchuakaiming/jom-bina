<script lang="ts">
	/**
	 * Steward page showing submitted missions, admin review feedback, and
	 * suggestion status with forms to suggest edits or deletions.
	 */
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	/* -------------------------------------------------------------------------- */
	/* Helpers                                                                    */
	/* -------------------------------------------------------------------------- */

	function statusLabel(status: 'pending' | 'approved' | 'rejected'): string {
		if (status === 'approved') return 'Approved';
		if (status === 'rejected') return 'Rejected';
		return 'Waiting for admin review';
	}

	function suggestionStatusLabel(status: 'pending' | 'approved' | 'rejected'): string {
		if (status === 'approved') return 'Suggestion approved';
		if (status === 'rejected') return 'Suggestion rejected';
		return 'Suggestion waiting for admin review';
	}

	/**
	 * Formats an ISO date string for display.
	 */
	function formatSubmittedDate(value: string | null): string {
		if (!value) {
			return '';
		}

		const date = new Date(value);
		if (Number.isNaN(date.getTime())) {
			return '';
		}

		return date.toLocaleDateString('en-MY', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}
</script>

<svelte:head>
	<title>Warisan | Submitted Missions</title>
</svelte:head>

<section class="steward-page" aria-labelledby="submitted-missions-title">
	<p class="steward-page__back"><a href="/steward">Back to Steward Dashboard</a></p>
	<h1 id="submitted-missions-title">Submitted missions</h1>
	<p class="steward-page__intro">
		See the review status of missions in your community. If a mission is rejected, read the admin comment
		before suggesting a new version. Suggested edits and deletions take effect only after an admin approves them.
	</p>

	{#if form?.message}
		<p class="steward-message" class:steward-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	{#if data.missions.length === 0}
		<p class="submitted-missions__empty">You have not submitted any missions yet.</p>
	{:else}
		<ul class="submitted-missions__list">
			{#each data.missions as mission (mission.id)}
				<li class="submitted-missions__item submitted-missions__item--{mission.status}">
					<div class="submitted-missions__header">
						<p class="submitted-missions__title">{mission.title}</p>
						<p class="submitted-missions__status submitted-missions__status--{mission.status}">{statusLabel(mission.status)}</p>
					</div>
					{#if formatSubmittedDate(mission.createdAt)}
						<p class="submitted-missions__date">Submitted on {formatSubmittedDate(mission.createdAt)}</p>
					{/if}
					{#if mission.reviewComment}
						<p class="submitted-missions__comment"><strong>Admin comment:</strong> {mission.reviewComment}</p>
					{/if}

					{#if mission.suggestion}
						<div class="submitted-missions__suggestion submitted-missions__suggestion--{mission.suggestion.status}">
							<p class="submitted-missions__suggestion-status">
								{suggestionStatusLabel(mission.suggestion.status)} —
								{mission.suggestion.kind === 'edit' ? 'suggested edit' : 'suggested deletion'}
							</p>
							{#if mission.suggestion.kind === 'edit'}
								<dl class="submitted-missions__suggestion-details">
									<div>
										<dt>Suggested title</dt>
										<dd>{mission.suggestion.title}</dd>
									</div>
									<div>
										<dt>Suggested how to complete</dt>
										<dd>{mission.suggestion.completionCriteria}</dd>
									</div>
								</dl>
							{/if}
							{#if mission.suggestion.status === 'rejected' && mission.suggestion.reviewComment}
								<p class="submitted-missions__comment"><strong>Admin comment:</strong> {mission.suggestion.reviewComment}</p>
							{/if}
						</div>
					{:else}
						<details class="submitted-missions__suggest">
							<summary>Suggest a change</summary>
							<form method="POST" action="?/suggest" use:enhance class="steward-form">
								<input type="hidden" name="missionId" value={mission.id} />
								<input type="hidden" name="kind" value="delete" />
								<div class="steward-form__field">
									<span>Deletion</span>
									<p class="submitted-missions__hint">Suggest removing this mission. An admin decides whether it is deleted.</p>
								</div>
								<button type="submit" class="steward-form__button steward-form__button--danger">Suggest deletion</button>
							</form>
							<form method="POST" action="?/suggest" use:enhance class="steward-form">
								<input type="hidden" name="missionId" value={mission.id} />
								<input type="hidden" name="kind" value="edit" />
								<label class="steward-form__field">
									<span>Title</span>
									<input class="steward-form__input" type="text" name="title" value={mission.title} required />
								</label>
								<label class="steward-form__field">
									<span>Mission type</span>
									<select class="steward-form__input" name="missionType" required>
										{#each data.missionTypes as missionType (missionType.value)}
											<option value={missionType.value}>{missionType.label}</option>
										{/each}
									</select>
								</label>
								<label class="steward-form__field">
									<span>Description</span>
									<textarea class="steward-form__input" name="description" rows="3" required>{mission.description}</textarea>
								</label>
								<label class="steward-form__field">
									<span>How to complete</span>
									<textarea class="steward-form__input" name="completionCriteria" rows="3" required>{mission.completionCriteria}</textarea>
								</label>
								<label class="steward-form__field">
									<span>Stamp label</span>
									<input class="steward-form__input" type="text" name="stampLabel" value={mission.stampLabel} required />
								</label>
								<button type="submit" class="steward-form__button">Suggest edit</button>
							</form>
						</details>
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
	.steward-message { padding: 0.75rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.steward-message--error { background: #fef2f2; border-color: #fecaca; }
	.steward-form { display: grid; gap: 0.75rem; margin-top: 0.75rem; }
	.steward-form__field { display: grid; gap: 0.375rem; }
	.steward-form__field span { font-weight: 600; font-size: 0.95rem; }
	.steward-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.steward-form__button { padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.steward-form__button--danger { background: #b91c1c; }
	.submitted-missions__empty { margin: 0; color: var(--color-muted); }
	.submitted-missions__list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
	.submitted-missions__item { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1rem; }
	.submitted-missions__header { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
	.submitted-missions__title { margin: 0; font-weight: 600; }
	.submitted-missions__status { margin: 0; font-size: 0.9rem; font-weight: 600; }
	.submitted-missions__status--approved { color: #166534; }
	.submitted-missions__status--rejected { color: #b91c1c; }
	.submitted-missions__status--pending { color: #92400e; }
	.submitted-missions__item--pending { background: #fffbeb; border-color: #fcd34d; }
	.submitted-missions__item--approved { background: #f0fdf4; border-color: #86efac; }
	.submitted-missions__item--rejected { background: #fef2f2; border-color: #fca5a5; }
	.submitted-missions__date { margin: 0.5rem 0 0; font-size: 0.9rem; color: var(--color-muted); }
	.submitted-missions__comment { margin: 0.75rem 0 0; padding: 0.75rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 0.5rem; color: #7c2d12; }
	.submitted-missions__suggest { margin-top: 0.75rem; border-top: 1px solid var(--color-border); padding-top: 0.75rem; }
	.submitted-missions__hint { margin: 0; color: var(--color-muted); font-size: 0.9rem; }
	.submitted-missions__suggestion { margin: 0.75rem 0 0; padding: 0.75rem; border: 1px solid var(--color-border); border-radius: 0.5rem; }
	.submitted-missions__suggestion--pending { background: #fffbeb; border-color: #fcd34d; }
	.submitted-missions__suggestion--approved { background: #f0fdf4; border-color: #86efac; }
	.submitted-missions__suggestion--rejected { background: #fef2f2; border-color: #fca5a5; }
	.submitted-missions__suggestion-status { margin: 0; font-weight: 600; font-size: 0.9rem; }
	.submitted-missions__suggestion-details { margin: 0.5rem 0 0; display: grid; gap: 0.5rem; }
	.submitted-missions__suggestion-details dt { font-weight: 600; font-size: 0.85rem; }
	.submitted-missions__suggestion-details dd { margin: 0.25rem 0 0; }
</style>

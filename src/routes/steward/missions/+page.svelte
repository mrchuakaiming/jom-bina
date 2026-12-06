<script lang="ts">
	/**
	 * Steward page for creating missions and viewing review feedback.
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
	<title>Warisan | Create a Mission</title>
</svelte:head>

<section class="steward-page" aria-labelledby="create-mission-title">
	<p class="steward-page__back"><a href="/steward">Back to Steward Dashboard</a></p>
	<h1 id="create-mission-title">Create a mission</h1>
	<p class="steward-page__intro">
		Create a mission for your linked community. New missions are sent to an admin for review before
		they appear in the passport.
	</p>

	{#if form?.message}
		<p class="steward-message" class:steward-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	<form method="POST" use:enhance class="steward-form">
		<label class="steward-form__field">
			<span>Title</span>
			<input name="title" type="text" required class="steward-form__input" />
		</label>
		<label class="steward-form__field">
			<span>Description</span>
			<textarea name="description" required class="steward-form__input" rows="3"></textarea>
		</label>
		<label class="steward-form__field">
			<span>Completion criteria</span>
			<textarea name="completionCriteria" required class="steward-form__input" rows="3"></textarea>
		</label>
		<label class="steward-form__field">
			<span>Stamp label</span>
			<input name="stampLabel" type="text" required class="steward-form__input" />
		</label>
		<button type="submit" class="steward-form__button">Submit mission for review</button>
	</form>

	<section class="submitted-missions" aria-labelledby="submitted-missions-title">
		<h2 id="submitted-missions-title">Your submitted missions</h2>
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
</section>

<style>
	.steward-page { display: grid; gap: 1rem; max-width: 42rem; }
	.steward-page__back { margin: 0; }
	.steward-page__intro { margin: 0; color: var(--color-muted); }
	.steward-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.steward-message--error { background: #fef2f2; border-color: #fecaca; }
	.steward-form { display: grid; gap: 1rem; margin-top: 0.5rem; }
	.steward-form__field { display: grid; gap: 0.375rem; }
	.steward-form__field span { font-weight: 600; }
	.steward-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.steward-form__button { justify-self: start; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.steward-form__button:hover { background: var(--color-accent); }
	.submitted-missions { margin-top: 1rem; display: grid; gap: 0.75rem; }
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

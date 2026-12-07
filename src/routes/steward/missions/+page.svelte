<script lang="ts">
	/**
	 * Steward page for creating missions for admin review.
	 */
	import type { ActionData } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	interface Props {
		form: ActionData;
		data: { missionTypes: ReadonlyArray<{ value: string; label: string }> };
	}

	let { form, data }: Props = $props();

	// True once the form has been submitted. The plain form POST navigates
	// away (and a server validation failure re-renders the page), so the flag
	// only needs to cover the window between the first click and the response:
	// an impatient double-click otherwise submits the mission twice, creating
	// duplicate pending missions for the admin to review.
	let isSubmitting = $state(false);

	function handleSubmit() {
		isSubmitting = true;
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

	<form method="POST" onsubmit={handleSubmit} class="steward-form">
		<label class="steward-form__field">
			<span>Title</span>
			<input name="title" type="text" required class="steward-form__input" />
		</label>
		<label class="steward-form__field">
			<span>Mission type</span>
			<select name="missionType" required class="steward-form__input">
				<option value="" disabled>Select a mission type</option>
				{#each data.missionTypes as missionType (missionType.value)}
					<option value={missionType.value}>{missionType.label}</option>
				{/each}
			</select>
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
		<button
			type="submit"
			class="steward-form__button"
			disabled={isSubmitting}
			aria-busy={isSubmitting}
		>
			{isSubmitting ? 'Submitting…' : 'Submit mission for review'}
		</button>
	</form>

	<p class="steward-page__link">Want to check review feedback? <a href="/steward/missions/submitted">See submitted missions</a>.</p>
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
	.steward-form__button:disabled { opacity: 0.6; cursor: progress; }
	.steward-page__link { margin: 0; color: var(--color-muted); }
</style>

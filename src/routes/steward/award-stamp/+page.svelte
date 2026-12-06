<script lang="ts">
	/**
	 * Steward page for awarding mission stamps by passport QR/token.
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
	<title>Warisan | Award a Stamp</title>
</svelte:head>

<section class="steward-page" aria-labelledby="award-title">
	<p class="steward-page__back"><a href="/steward">Back to Steward Dashboard</a></p>
	<h1 id="award-title">Award a stamp</h1>
	<p class="steward-page__intro">
		Scan or enter a user's passport token, then select the approved mission they completed.
	</p>

	{#if form?.message}
		<p class="steward-message" class:steward-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	<form method="POST" use:enhance class="steward-form">
		<label class="steward-form__field">
			<span>Passport token</span>
			<input name="qrToken" type="text" required class="steward-form__input" value={data.awardTokenPrefill} />
		</label>
		<label class="steward-form__field">
			<span>Mission</span>
			<select name="missionId" required class="steward-form__input">
				<option value="">Select a mission</option>
				{#each data.missions as mission (mission.id)}
					<option value={mission.id}>{mission.title} ({mission.communityName})</option>
				{/each}
			</select>
		</label>
		<button type="submit" class="steward-form__button">Award stamp</button>
	</form>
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
</style>

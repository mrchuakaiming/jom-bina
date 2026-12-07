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

	// True while an award submission is in flight. This form uses
	// use:enhance and the action returns a result without navigating, so the
	// flag must reset when the action result arrives. The database's
	// one-stamp-per-mission constraint already blocks duplicate awards; the
	// guard stops the steward from seeing the confusing duplicate error
	// after an impatient double-click.
	let isSubmitting = $state(false);

	async function handleAwardSubmit({ cancel }: { cancel: () => void }) {
		if (isSubmitting) {
			// A second submission while the first request is running submits nothing.
			cancel();
			return;
		}

		isSubmitting = true;

		// A custom submit callback replaces enhance's default result handling,
		// so update() must be called to apply the action result (which renders
		// the form feedback) and reset the in-flight state.
		return async ({ update }: { update: (opts?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			isSubmitting = false;
		};
	}
</script>

<svelte:head>
	<title>Warisan | Award a Stamp</title>
</svelte:head>

<section class="steward-page" aria-labelledby="award-title">
	<p class="steward-page__back"><a href="/steward">Back to Steward Dashboard</a></p>
	<h1 id="award-title">Award a stamp</h1>
	<p class="steward-page__intro">
		Scan or enter a user's passport token, then select the approved mission from your community
		they completed.
	</p>

	{#if form?.message}
		<p class="steward-message" class:steward-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	{#if data.awardTokenPrefill}
		<div class="award-scan" role="status">
			<p class="award-scan__title">QR code scanned</p>
			<p class="award-scan__text">
				A visitor's passport token was scanned. Select the mission they completed from your
				community's list below and submit to award their stamp.
			</p>
			<p class="award-scan__token">Token: <span>{data.awardTokenPrefill}</span></p>
		</div>
	{/if}

	{#if data.missions.length === 0}
		<p class="steward-page__empty">
			Your community has no approved missions yet. Create one and wait for admin approval before
			awarding stamps.
		</p>
	{:else}
		<form method="POST" use:enhance={handleAwardSubmit} class="steward-form">
			<label class="steward-form__field">
				<span>Passport token</span>
				<input name="qrToken" type="text" required class="steward-form__input" value={data.awardTokenPrefill} />
			</label>
			<label class="steward-form__field">
				<span>Mission from your community</span>
				<select name="missionId" required class="steward-form__input">
					<option value="">Select a mission</option>
					{#each data.missions as mission (mission.id)}
						<option value={mission.id}>{mission.title} ({mission.missionType})</option>
					{/each}
				</select>
			</label>
			<button
				type="submit"
				class="steward-form__button"
				disabled={isSubmitting}
				aria-busy={isSubmitting}
			>
				{isSubmitting ? 'Submitting…' : 'Award stamp'}
			</button>
		</form>
	{/if}
</section>

<style>
	.steward-page { display: grid; gap: 1rem; max-width: 42rem; }
	.steward-page__back { margin: 0; }
	.steward-page__intro { margin: 0; color: var(--color-muted); }
	.steward-form { display: grid; gap: 1rem; margin-top: 0.5rem; }
	.steward-form__field { display: grid; gap: 0.375rem; }
	.steward-form__field span { font-weight: 600; }
	.steward-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.steward-form__button { justify-self: start; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.steward-form__button:hover { background: var(--color-accent); }
	.steward-form__button:disabled { opacity: 0.6; cursor: progress; }
	.award-scan { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.award-scan__title { margin: 0 0 0.25rem; font-weight: 600; }
	.award-scan__text { margin: 0; color: var(--color-muted); }
	.award-scan__token { margin: 0.5rem 0 0; font-size: 0.9rem; color: var(--color-muted); word-break: break-all; }
	.steward-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.steward-message--error { background: #fef2f2; border-color: #fecaca; }
	.steward-page__empty { margin: 0; color: var(--color-muted); }
</style>

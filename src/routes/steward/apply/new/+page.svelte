<script lang="ts">
	/**
	 * Page for submitting a new steward application.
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
	<title>Warisan | New Steward Application</title>
</svelte:head>

<section class="steward-page" aria-labelledby="new-application-title">
	<p class="steward-page__back"><a href="/steward/apply">Back to Apply to be a steward</a></p>
	<h1 id="new-application-title">New application</h1>
	<p class="steward-page__intro">
		Tell the admins about your connection to the community you want to represent. Your role stays
		a regular user until an admin approves your application.
	</p>

	{#if form?.message}
		<p class="apply-message" class:apply-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	<form method="POST" use:enhance class="apply-form">
		<label class="apply-form__field">
			<span>Your name</span>
			<input name="applicantName" type="text" required class="apply-form__input" />
		</label>
		<label class="apply-form__field">
			<span>Community to represent</span>
			<select name="communityId" required class="apply-form__input">
				<option value="" disabled selected>Select a community</option>
				{#each data.communities as community (community.id)}
					<option value={community.id}>{community.name}</option>
				{/each}
			</select>
		</label>
		<label class="apply-form__field">
			<span>Statement of connection</span>
			<textarea
				name="statement"
				required
				class="apply-form__input"
				rows="5"
				minlength="20"
				maxlength="2000"
				placeholder="Who are you, how are you connected to this community, and why should you represent it?"
			></textarea>
		</label>
		<button type="submit" class="apply-form__button">Submit application</button>
	</form>
</section>

<style>
	.steward-page { display: grid; gap: 1rem; max-width: 42rem; }
	.steward-page__back { margin: 0; }
	.steward-page__intro { margin: 0; color: var(--color-muted); }
	.apply-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.apply-message--error { background: #fef2f2; border-color: #fecaca; }
	.apply-form { display: grid; gap: 1rem; margin-top: 0.5rem; }
	.apply-form__field { display: grid; gap: 0.375rem; }
	.apply-form__field span { font-weight: 600; }
	.apply-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.apply-form__button { justify-self: start; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.apply-form__button:hover { background: var(--color-accent); }
</style>

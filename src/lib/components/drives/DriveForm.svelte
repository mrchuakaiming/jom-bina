<!--
  @file Shared donation drive create/edit form used by the NGO routes.
-->

<script lang="ts">
	import type {
		DonationDriveErrors,
		DonationDriveInput,
	} from '#lib/server/drive-validation.js';

	interface DriveFormCommunity {
		id: string;
		name: string;
	}

	interface Props {
		heading: string;
		communities: DriveFormCommunity[];
		/** Existing drive values when editing; empty defaults when creating. */
		drive?: Partial<DonationDriveInput> | null;
		errors?: DonationDriveErrors | null;
		error?: string | null;
		submitLabel: string;
		formAction: string;
	}

	let {
		heading,
		communities,
		drive = null,
		errors = null,
		error = null,
		submitLabel,
		formAction
	}: Props = $props();

	// True once the form has been submitted. The plain form POST navigates
	// away (and a server validation failure re-renders the page), so the flag
	// only needs to cover the window between the first click and the response:
	// an impatient double-click otherwise submits the drive twice, creating
	// duplicate pending submissions for the NGO to clean up.
	let isSubmitting = $state(false);

	function handleSubmit() {
		isSubmitting = true;
	}
</script>

<!-- UI --------------------------------------------------------------------- -->
<section class="drive-form" aria-labelledby="drive-form-title">
	<h1 id="drive-form-title">{heading}</h1>
	<p>
		Submissions are reviewed by a platform administrator before they appear publicly. This is a
		demo; no money is collected through this website.
	</p>

	{#if error}
		<p class="drive-form__message drive-form__message--error" role="alert">{error}</p>
	{/if}

	<form
		class="drive-form__fields"
		method="POST"
		action={formAction}
		onsubmit={handleSubmit}
	>
		<div class="drive-form__field">
			<label class="drive-form__label" for="communityId">Community</label>
			<select class="drive-form__input" id="communityId" name="communityId" required>
				<option value="">Choose a community</option>
				{#each communities as community (community.id)}
					<option value={community.id} selected={drive?.communityId === community.id}>
						{community.name}
					</option>
				{/each}
			</select>
			{#if errors?.communityId}
				<p class="drive-form__error">{errors.communityId}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="title">Title</label>
			<input
				class="drive-form__input"
				id="title"
				name="title"
				type="text"
				required
				maxlength={200}
				value={drive?.title ?? ''}
			/>
			{#if errors?.title}
				<p class="drive-form__error">{errors.title}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="summary">Summary</label>
			<textarea class="drive-form__input" id="summary" name="summary" required rows={3}>
				{drive?.summary ?? ''}
			</textarea>
			{#if errors?.summary}
				<p class="drive-form__error">{errors.summary}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="goal">Donation goal</label>
			<textarea class="drive-form__input" id="goal" name="goal" required rows={3}>
				{drive?.goal ?? ''}
			</textarea>
			{#if errors?.goal}
				<p class="drive-form__error">{errors.goal}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="impactExplanation">Impact explanation</label>
			<textarea
				class="drive-form__input"
				id="impactExplanation"
				name="impactExplanation"
				required
				rows={3}
			>
				{drive?.impactExplanation ?? ''}
			</textarea>
			{#if errors?.impactExplanation}
				<p class="drive-form__error">{errors.impactExplanation}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="joiningInstructions">Joining instructions</label>
			<textarea
				class="drive-form__input"
				id="joiningInstructions"
				name="joiningInstructions"
				required
				rows={3}
			>
				{drive?.joiningInstructions ?? ''}
			</textarea>
			{#if errors?.joiningInstructions}
				<p class="drive-form__error">{errors.joiningInstructions}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="eventDate">Event date (optional)</label>
			<input
				class="drive-form__input"
				id="eventDate"
				name="eventDate"
				type="date"
				value={drive?.eventDate ?? ''}
			/>
			{#if errors?.eventDate}
				<p class="drive-form__error">{errors.eventDate}</p>
			{/if}
		</div>

		<div class="drive-form__field">
			<label class="drive-form__label" for="location">Location or online note (optional)</label>
			<input
				class="drive-form__input"
				id="location"
				name="location"
				type="text"
				placeholder="Physical location, or e.g. Online — join via link"
				value={drive?.location ?? ''}
			/>
			{#if errors?.location}
				<p class="drive-form__error">{errors.location}</p>
			{/if}
		</div>

		<button
			class="drive-form__button"
			type="submit"
			disabled={isSubmitting}
			aria-busy={isSubmitting}
		>
			{isSubmitting ? 'Submitting…' : submitLabel}
		</button>
	</form>
</section>

<style>
	.drive-form {
		max-width: 40rem;
	}

	.drive-form__message {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.drive-form__message--error {
		background: #fef2f2;
		border-color: #fecaca;
	}

	.drive-form__fields {
		display: grid;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.drive-form__field {
		display: grid;
		gap: 0.375rem;
	}

	.drive-form__label {
		font-weight: 600;
	}

	.drive-form__input {
		width: 100%;
		padding: 0.75rem 0.875rem;
		border: 1px solid #9aa5b1;
		border-radius: 0.5rem;
		font: inherit;
		color: inherit;
		background: #ffffff;
	}

	.drive-form__error {
		margin: 0;
		color: #b91c1c;
		font-size: 0.9rem;
	}

	.drive-form__button {
		justify-self: start;
		padding: 0.75rem 1.25rem;
		border: 0;
		border-radius: 0.5rem;
		background: var(--color-accent-strong);
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.drive-form__button:hover {
		background: var(--color-accent);
	}

	.drive-form__button:disabled {
		opacity: 0.6;
		cursor: progress;
	}
</style>

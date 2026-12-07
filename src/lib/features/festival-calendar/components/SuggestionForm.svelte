<!--
  @file Form for suggesting a new festival or proposing an edit to one.
-->
<script lang="ts">
	/**
	 * Suggestion form collecting an ordinary user's festival proposal.
	 */

	/* ------------------------------------------------------------------------ */
	/* Types                                                                    */
	/* ------------------------------------------------------------------------ */

	/** A validation or request error tied to one suggestion field. */
	export type SuggestionFormError = {
		field: string;
		message: string;
	};

	/** Data the server action returns on failure for redisplay. */
	export type SuggestionFormData = {
		message?: string;
		errors?: SuggestionFormError[];
		values?: {
			communityId?: string;
			festivalId?: string;
			name?: string;
			description?: string;
			howItIsCelebrated?: string;
			eventDate?: string;
			season?: string;
			note?: string;
		};
	};

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		/** Heading shown above the form. */
		title: string;
		/** Server action name the form posts to. */
		actionName: 'new' | 'edit';
		/** Communities offered for a new-festival suggestion. */
		communities?: { id: string; name: string }[];
		/** Target festival of an edit suggestion. */
		targetFestival?: {
			id: string;
			name: string;
			description: string;
			howItIsCelebrated: string;
			eventDate: string | null;
			season: string | null;
		};
		/** Validation or submission errors returned by the server action. */
		form?: SuggestionFormData | null;
	}

	let {
		title,
		actionName,
		communities = [],
		targetFestival = undefined,
		form = undefined
	}: Props = $props();

	const submitLabel = $derived(
		actionName === 'new' ? 'Submit suggestion' : 'Submit edit suggestion'
	);

	const errorByField = $derived(new Map(form?.errors?.map((e) => [e.field, e.message]) ?? []));

	// True once the form has been submitted. The plain form POST navigates
	// away (and a server validation failure re-renders the page), so the flag
	// only needs to cover the window between the first click and the response:
	// an impatient double-click otherwise submits the suggestion twice, and
	// duplicate pending suggestions are not blocked anywhere else.
	let isSubmitting = $state(false);

	function handleSubmit() {
		isSubmitting = true;
	}
</script>

<!-- UI --------------------------------------------------------------------- -->
<section class="suggestion-form" aria-labelledby="suggestion-form-title">
	<h1 id="suggestion-form-title">{title}</h1>
	<p class="suggestion-form__intro">
		Your suggestion is sent to the community's steward for review. It does not change the
		published calendar until the steward approves it.
	</p>

	{#if form?.message}
		<p class="suggestion-form__message" role="alert">{form.message}</p>
	{/if}

	<form
		class="suggestion-form__form"
		method="POST"
		action="?/{actionName}"
		onsubmit={handleSubmit}
	>
		{#if actionName === 'new'}
			<div class="suggestion-form__field">
				<label class="suggestion-form__label" for="communityId">Community</label>
				<select
					class="suggestion-form__input"
					id="communityId"
					name="communityId"
					required
				>
					<option value="">Choose a community</option>
					{#each communities as community (community.id)}
						<option value={community.id}>{community.name}</option>
					{/each}
				</select>
				{#if errorByField.has('communityId')}
					<p class="suggestion-form__error" role="alert">{errorByField.get('communityId')}</p>
				{/if}
			</div>
		{:else if targetFestival}
			<input type="hidden" name="festivalId" value={targetFestival.id} />
			<p class="suggestion-form__target">
				Suggesting an edit for <strong>{targetFestival.name}</strong>. Leave a field empty to keep
				its current value.
			</p>
		{/if}

		<div class="suggestion-form__field">
			<label class="suggestion-form__label" for="name">
				{actionName === 'new' ? 'Festival name' : 'Proposed festival name'}
			</label>
			<input
				class="suggestion-form__input"
				id="name"
				name="name"
				type="text"
				maxlength="120"
				required={actionName === 'new'}
				placeholder={actionName === 'new' ? undefined : targetFestival?.name}
				value={form?.values?.name ?? ''}
			/>
			{#if errorByField.has('name')}
				<p class="suggestion-form__error" role="alert">{errorByField.get('name')}</p>
			{/if}
		</div>

		<fieldset class="suggestion-form__fieldset">
			<legend>When it happens</legend>
			<p class="suggestion-form__hint">
				{#if actionName === 'new'}
					Enter either an exact date or a seasonal description — exactly one of the two.
				{:else}
					Leave both empty to keep the current date or season, or enter one to propose a change.
				{/if}
			</p>

			<div class="suggestion-form__field">
				<label class="suggestion-form__label" for="eventDate">
					{actionName === 'new' ? 'Exact date' : 'Proposed exact date'}
				</label>
				<input
					class="suggestion-form__input"
					id="eventDate"
					name="eventDate"
					type="date"
					value={form?.values?.eventDate ?? ''}
				/>
				{#if errorByField.has('eventDate')}
					<p class="suggestion-form__error" role="alert">{errorByField.get('eventDate')}</p>
				{/if}
			</div>

			<div class="suggestion-form__field">
				<label class="suggestion-form__label" for="season">
					{actionName === 'new' ? 'Season' : 'Proposed season'}
				</label>
				<input
					class="suggestion-form__input"
					id="season"
					name="season"
					type="text"
					maxlength="200"
					placeholder="For example: Around March–April; confirm with organisers"
					value={form?.values?.season ?? ''}
				/>
				{#if errorByField.has('season')}
					<p class="suggestion-form__error" role="alert">{errorByField.get('season')}</p>
				{/if}
			</div>
		</fieldset>

		<div class="suggestion-form__field">
			<label class="suggestion-form__label" for="description">
				{actionName === 'new' ? 'Description' : 'Proposed description'}
			</label>
			<textarea
				class="suggestion-form__input suggestion-form__textarea"
				id="description"
				name="description"
				rows="4"
				maxlength="3000"
				required={actionName === 'new'}
				placeholder={actionName === 'new' ? undefined : targetFestival?.description}>{form?.values?.description ?? ''}</textarea>
			{#if errorByField.has('description')}
				<p class="suggestion-form__error" role="alert">{errorByField.get('description')}</p>
			{/if}
		</div>

		<div class="suggestion-form__field">
			<label class="suggestion-form__label" for="howItIsCelebrated">
				{actionName === 'new' ? 'How it is celebrated' : 'Proposed celebration explanation'}
			</label>
			<textarea
				class="suggestion-form__input suggestion-form__textarea"
				id="howItIsCelebrated"
				name="howItIsCelebrated"
				rows="4"
				maxlength="3000"
				required={actionName === 'new'}
				placeholder={actionName === 'new'
					? undefined
					: targetFestival?.howItIsCelebrated}>{form?.values?.howItIsCelebrated ?? ''}</textarea>
			{#if errorByField.has('howItIsCelebrated')}
				<p class="suggestion-form__error" role="alert">{errorByField.get('howItIsCelebrated')}</p>
			{/if}
		</div>

		<div class="suggestion-form__field">
			<label class="suggestion-form__label" for="note">Note for the steward (optional)</label>
			<textarea
				class="suggestion-form__input suggestion-form__textarea"
				id="note"
				name="note"
				rows="3"
				maxlength="1000"
				placeholder="Share the source or context for your suggestion">{form?.values?.note ?? ''}</textarea>
			{#if errorByField.has('note')}
				<p class="suggestion-form__error" role="alert">{errorByField.get('note')}</p>
			{/if}
		</div>

		<button
			class="suggestion-form__submit"
			type="submit"
			disabled={isSubmitting}
			aria-busy={isSubmitting}
		>
			{isSubmitting ? 'Submitting…' : submitLabel}
		</button>
	</form>
</section>

<style>
	.suggestion-form {
		max-width: 40rem;
	}

	.suggestion-form__intro {
		margin-bottom: 1.25rem;
	}

	.suggestion-form__message {
		margin-bottom: 1rem;
		padding: 0.875rem 1rem;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: var(--radius);
		color: #991b1b;
	}

	.suggestion-form__form {
		display: grid;
		gap: 1.25rem;
	}

	.suggestion-form__field {
		display: grid;
		gap: 0.375rem;
	}

	.suggestion-form__fieldset {
		display: grid;
		gap: 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		padding: 1rem;
	}

	.suggestion-form__label {
		font-weight: 600;
	}

	.suggestion-form__input {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		font: inherit;
	}

	.suggestion-form__textarea {
		resize: vertical;
	}

	.suggestion-form__hint {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.875rem;
	}

	.suggestion-form__target {
		margin: 0;
		padding: 0.875rem 1rem;
		background: #eef4f0;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.suggestion-form__error {
		margin: 0;
		color: #b91c1c;
		font-size: 0.875rem;
	}

	.suggestion-form__submit {
		justify-self: start;
		padding: 0.5rem 1.25rem;
		border: none;
		border-radius: 0.35rem;
		background: var(--color-accent-strong, #2f6f4f);
		color: #ffffff;
		font-weight: 600;
	}

	.suggestion-form__submit:disabled {
		opacity: 0.6;
		cursor: progress;
	}
</style>

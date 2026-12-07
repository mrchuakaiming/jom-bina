<!--
  @file Shared steward festival form for creating and editing festivals.
-->
<script lang="ts">
	/**
	 * Festival form collecting the steward-managed festival fields.
	 */

	/* ------------------------------------------------------------------------ */
	/* Types                                                                    */
	/* ------------------------------------------------------------------------ */

	/** A validation or request error tied to one festival field. */
	export type FestivalFormError = {
		field: string;
		message: string;
	};

	/** Data the server action returns on failure for redisplay. */
	export type FestivalFormData = {
		message?: string;
		errors?: FestivalFormError[];
		values?: {
			name?: string;
			description?: string;
			howItIsCelebrated?: string;
			eventDate?: string;
			season?: string;
		};
	};

	/* ------------------------------------------------------------------------ */
	/* Props                                                                    */
	/* ------------------------------------------------------------------------ */

	interface Props {
		/** Heading shown above the form. */
		title: string;
		/** Server action name the form posts to, e.g. "create" or "edit". */
		actionName: string;
		/** Festival ID for edits; omitted when creating. */
		festivalId?: string;
		/** Previously saved values shown when editing. */
		initialValues?: {
			name: string;
			description: string;
			howItIsCelebrated: string;
			eventDate: string | null;
			season: string | null;
			imagePath: string | null;
		};
		/** Validation or save errors returned by the server action. */
		form?: FestivalFormData | null;
		/** Submit button label. */
		submitLabel: string;
	}

	let {
		title,
		actionName,
		festivalId = undefined,
		initialValues = {
			name: '',
			description: '',
			howItIsCelebrated: '',
			eventDate: null,
			season: null,
			imagePath: null
		},
		form = undefined,
		submitLabel
	}: Props = $props();

	/* ------------------------------------------------------------------------ */
	/* UI data                                                                  */
	/* ------------------------------------------------------------------------ */

	const errorByField = $derived(new Map(form?.errors?.map((e) => [e.field, e.message]) ?? []));

	// True once the form has been submitted. The plain form POST navigates
	// away (and a server validation failure re-renders the page), so the flag
	// only needs to cover the window between the first click and the response:
	// an impatient double-click otherwise creates the festival twice, and
	// steward changes publish immediately with no review queue to catch it.
	let isSubmitting = $state(false);

	function handleSubmit() {
		isSubmitting = true;
	}
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>{title} | Warisan</title>
</svelte:head>

<section class="festival-form" aria-labelledby="festival-form-title">
	<h1 id="festival-form-title">{title}</h1>
	<p class="festival-form__intro">
		{#if actionName === 'create'}
			Saved festivals appear in the community calendar immediately.
		{:else}
			Saved changes appear in the community calendar immediately.
		{/if}
	</p>

	{#if form?.message}
		<p class="festival-form__message" role="alert">{form.message}</p>
	{/if}

	<form
		class="festival-form__form"
		method="POST"
		enctype="multipart/form-data"
		action="?/{actionName}"
		onsubmit={handleSubmit}
	>
		{#if festivalId}
			<input type="hidden" name="festivalId" value={festivalId} />
			{#if initialValues.imagePath}
				<!-- Keeps the stored image when the edit submits no new file. -->
				<input type="hidden" name="imagePath" value={initialValues.imagePath} />
			{/if}
		{/if}

		<div class="festival-form__field">
			<label class="festival-form__label" for="name">Festival name</label>
			<input
				class="festival-form__input"
				id="name"
				name="name"
				type="text"
				maxlength="120"
				required
				value={form?.values?.name ?? initialValues.name}
			/>
			{#if errorByField.has('name')}
				<p class="festival-form__error" role="alert">{errorByField.get('name')}</p>
			{/if}
		</div>

		<fieldset class="festival-form__fieldset">
			<legend>When it happens</legend>
			<p class="festival-form__hint">
				Enter either an exact date or a seasonal description — exactly one of the two.
			</p>

			<div class="festival-form__field">
				<label class="festival-form__label" for="eventDate">Exact date</label>
				<input
					class="festival-form__input"
					id="eventDate"
					name="eventDate"
					type="date"
					value={form?.values?.eventDate ?? initialValues.eventDate ?? ''}
				/>
				{#if errorByField.has('eventDate')}
					<p class="festival-form__error" role="alert">{errorByField.get('eventDate')}</p>
				{/if}
			</div>

			<div class="festival-form__field">
				<label class="festival-form__label" for="season">Season</label>
				<input
					class="festival-form__input"
					id="season"
					name="season"
					type="text"
					maxlength="200"
					placeholder="For example: Around March–April; confirm with organisers"
					value={form?.values?.season ?? initialValues.season ?? ''}
				/>
				{#if errorByField.has('season')}
					<p class="festival-form__error" role="alert">{errorByField.get('season')}</p>
				{/if}
			</div>
		</fieldset>

		<div class="festival-form__field">
			<label class="festival-form__label" for="description">Description</label>
			<textarea
				class="festival-form__input festival-form__textarea"
				id="description"
				name="description"
				rows="4"
				maxlength="3000"
				required>{form?.values?.description ?? initialValues.description}</textarea>
			{#if errorByField.has('description')}
				<p class="festival-form__error" role="alert">{errorByField.get('description')}</p>
			{/if}
		</div>

		<div class="festival-form__field">
			<label class="festival-form__label" for="howItIsCelebrated">How it is celebrated</label>
			<textarea
				class="festival-form__input festival-form__textarea"
				id="howItIsCelebrated"
				name="howItIsCelebrated"
				rows="4"
				maxlength="3000"
				required>{form?.values?.howItIsCelebrated ?? initialValues.howItIsCelebrated}</textarea>
			{#if errorByField.has('howItIsCelebrated')}
				<p class="festival-form__error" role="alert">{errorByField.get('howItIsCelebrated')}</p>
			{/if}
		</div>

		<div class="festival-form__field">
			<label class="festival-form__label" for="image">Festival image (optional)</label>
			<input
				class="festival-form__input festival-form__file"
				id="image"
				name="image"
				type="file"
				accept="image/jpeg,image/png,image/webp"
			/>
			<p class="festival-form__hint">
				JPEG, PNG, or WebP up to 5 MiB. The image is stored in your community's folder.
			</p>
			{#if errorByField.has('image')}
				<p class="festival-form__error" role="alert">{errorByField.get('image')}</p>
			{/if}
		</div>

		{#if actionName === 'edit' && initialValues.imagePath}
			<div class="festival-form__field">
				<label class="festival-form__label" for="removeImage">Remove the current image</label>
				<input class="festival-form__checkbox" id="removeImage" name="removeImage" type="checkbox" />
				<p class="festival-form__hint">
					Check this to publish the festival without an image. Leave the file field empty to keep
					the current one.
				</p>
			</div>
		{/if}

		<button
			class="festival-form__submit"
			type="submit"
			disabled={isSubmitting}
			aria-busy={isSubmitting}
		>
			{isSubmitting ? 'Submitting…' : submitLabel}
		</button>
	</form>
</section>

<style>
	.festival-form {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.5rem 1rem 3rem;
	}

	.festival-form__intro {
		margin-bottom: 1.25rem;
	}

	.festival-form__message {
		margin-bottom: 1rem;
		padding: 0.875rem 1rem;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: var(--radius);
		color: #991b1b;
	}

	.festival-form__form {
		display: grid;
		gap: 1.25rem;
	}

	.festival-form__field {
		display: grid;
		gap: 0.35rem;
	}

	.festival-form__fieldset {
		display: grid;
		gap: 1rem;
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.festival-form__label {
		font-weight: 600;
	}

	.festival-form__input,
	.festival-form__textarea,
	.festival-form__file,
	.festival-form__checkbox {
		min-height: 2.5rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 0.35rem;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
	}

	.festival-form__textarea {
		resize: vertical;
	}

	.festival-form__hint {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.85rem;
	}

	.festival-form__error {
		margin: 0;
		color: #b91c1c;
		font-size: 0.9rem;
	}

	.festival-form__submit {
		min-height: 2.75rem;
		padding: 0.5rem 1.25rem;
		border: none;
		border-radius: 0.35rem;
		background: var(--color-accent-strong, #2f6f4f);
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.festival-form__submit:disabled {
		opacity: 0.6;
		cursor: progress;
	}
</style>

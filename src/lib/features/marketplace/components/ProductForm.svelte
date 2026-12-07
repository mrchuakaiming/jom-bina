<!--
  @file Shared steward product form for creating and editing products.
-->
<script lang="ts">
	/**
	 * Product form collecting the required steward product fields.
	 */

	/* ------------------------------------------------------------------------ */
	/* Types                                                                    */
	/* ------------------------------------------------------------------------ */

	/** A validation or request error tied to one product field. */
	export type ProductFormError = {
		field: string;
		message: string;
	};

	/** Data the server action returns on failure for redisplay. */
	export type ProductFormData = {
		message?: string;
		errors?: ProductFormError[];
		values?: {
			name?: string;
			description?: string;
			communityStory?: string;
			category?: string;
			priceLabel?: string;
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
		/** Product ID for edits; omitted when creating. */
		productId?: string;
		/** Previously saved values shown when editing. */
		initialValues?: {
			name: string;
			description: string;
			communityStory: string;
			category: string;
			priceLabel: string;
			imagePath: string | null;
		};
		/** Validation or save errors returned by the server action. */
		form?: ProductFormData | null;
		/** Submit button label. */
		submitLabel: string;
	}

	let {
		title,
		actionName,
		productId = undefined,
		initialValues = {
			name: '',
			description: '',
			communityStory: '',
			category: '',
			priceLabel: '',
			imagePath: null
		},
		form = undefined,
		submitLabel
	}: Props = $props();

	// True once the form has been submitted. The plain form POST navigates
	// away (and a server validation failure re-renders the page), so the flag
	// only needs to cover the window between the first click and the response:
	// an impatient double-click otherwise submits the product twice, creating
	// duplicate pending products for the admin to review.
	let isSubmitting = $state(false);

	function handleSubmit() {
		isSubmitting = true;
	}

	/* ------------------------------------------------------------------------ */
	/* UI data                                                                  */
	/* ------------------------------------------------------------------------ */

	const CATEGORY_OPTIONS = [
		'Handicrafts',
		'Traditional Art',
		'Home Decor',
		'Clothing',
		'Accessories',
		'Food'
	];

	const errorByField = $derived(new Map(form?.errors?.map((e) => [e.field, e.message]) ?? []));
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>{title} | Warisan</title>
</svelte:head>

<section class="product-form" aria-labelledby="product-form-title">
	<h1 id="product-form-title">{title}</h1>
	<p class="product-form__intro">
		{#if actionName === 'create'}
			New products are submitted for admin approval before appearing in the marketplace.
		{:else}
			Edits to a public product await admin review; the approved version stays visible meanwhile.
		{/if}
	</p>

	{#if form?.message}
		<p class="product-form__message" role="alert">{form.message}</p>
	{/if}

	<form
		class="product-form__form"
		method="POST"
		enctype="multipart/form-data"
		action="?/{actionName}"
		onsubmit={handleSubmit}
	>
		{#if productId}
			<input type="hidden" name="productId" value={productId} />
			{#if initialValues.imagePath}
				<!-- Keeps the stored image when the edit submits no new file. -->
				<input type="hidden" name="imagePath" value={initialValues.imagePath} />
			{/if}
		{/if}

		<div class="product-form__field">
			<label class="product-form__label" for="name">Product name</label>
			<input
				class="product-form__input"
				id="name"
				name="name"
				type="text"
				maxlength="120"
				required
				value={form?.values?.name ?? initialValues.name}
			/>
			{#if errorByField.has('name')}
				<p class="product-form__error" role="alert">{errorByField.get('name')}</p>
			{/if}
		</div>

		<div class="product-form__field">
			<label class="product-form__label" for="category">Category</label>
			<select
				class="product-form__input"
				id="category"
				name="category"
				required
			>
				{#each CATEGORY_OPTIONS as option (option)}
					<option value={option} selected={form?.values?.category === option || (form?.values?.category === undefined && initialValues.category === option)}>
						{option}
					</option>
				{/each}
			</select>
			{#if errorByField.has('category')}
				<p class="product-form__error" role="alert">{errorByField.get('category')}</p>
			{/if}
		</div>

		<div class="product-form__field">
			<label class="product-form__label" for="priceLabel">Price label</label>
			<input
				class="product-form__input"
				id="priceLabel"
				name="priceLabel"
				type="text"
				maxlength="80"
				required
				placeholder="For example: Demo only — not for sale"
				value={form?.values?.priceLabel ?? initialValues.priceLabel}
			/>
			{#if errorByField.has('priceLabel')}
				<p class="product-form__error" role="alert">{errorByField.get('priceLabel')}</p>
			{/if}
		</div>

		<div class="product-form__field">
			<label class="product-form__label" for="description">Description</label>
			<textarea
				class="product-form__input product-form__textarea"
				id="description"
				name="description"
				rows="4"
				maxlength="3000"
				required>{form?.values?.description ?? initialValues.description}</textarea>
			{#if errorByField.has('description')}
				<p class="product-form__error" role="alert">{errorByField.get('description')}</p>
			{/if}
		</div>

		<div class="product-form__field">
			<label class="product-form__label" for="communityStory">Community story</label>
			<textarea
				class="product-form__input product-form__textarea"
				id="communityStory"
				name="communityStory"
				rows="4"
				maxlength="3000"
				required>{form?.values?.communityStory ?? initialValues.communityStory}</textarea>
			{#if errorByField.has('communityStory')}
				<p class="product-form__error" role="alert">{errorByField.get('communityStory')}</p>
			{/if}
		</div>

		<div class="product-form__field">
			<label class="product-form__label" for="image">Product image (optional)</label>
			<input
				class="product-form__input product-form__file"
				id="image"
				name="image"
				type="file"
				accept="image/jpeg,image/png,image/webp"
			/>
			<p class="product-form__hint">
				JPEG, PNG, or WebP up to 5 MiB. The image is stored in your community's folder and shows
				beside the product once it is approved.
			</p>
			{#if errorByField.has('image')}
				<p class="product-form__error" role="alert">{errorByField.get('image')}</p>
			{/if}
		</div>

		<button
			class="product-form__submit"
			type="submit"
			disabled={isSubmitting}
			aria-busy={isSubmitting}
		>
			{isSubmitting ? 'Submitting…' : submitLabel}
		</button>
	</form>

	<p class="product-form__back">
		<a href="/steward/products">Back to your products</a>
	</p>
</section>

<style>
	.product-form {
		max-width: 40rem;
	}

	.product-form__intro {
		color: var(--color-muted);
	}

	.product-form__message {
		padding: 0.875rem 1rem;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: var(--radius);
		color: #b91c1c;
	}

	.product-form__form {
		display: grid;
		gap: 1.25rem;
		margin-top: 1.5rem;
	}

	.product-form__field {
		display: grid;
		gap: 0.375rem;
	}

	.product-form__label {
		font-weight: 600;
	}

	.product-form__input {
		width: 100%;
		padding: 0.75rem 0.875rem;
		border: 1px solid #9aa5b1;
		border-radius: 0.5rem;
		font: inherit;
		color: inherit;
		background: #ffffff;
	}

	.product-form__textarea {
		resize: vertical;
	}

	.product-form__file {
		padding: 0.5rem;
	}

	.product-form__hint {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.95rem;
	}

	.product-form__error {
		margin: 0;
		color: #b91c1c;
		font-size: 0.95rem;
	}



	.product-form__submit {
		justify-self: start;
		padding: 0.75rem 1.5rem;
		border: 0;
		border-radius: 0.5rem;
		background: var(--color-accent-strong);
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.product-form__submit:hover {
		background: var(--color-accent);
	}

	.product-form__submit:disabled {
		opacity: 0.6;
		cursor: progress;
	}

	.product-form__back {
		margin-top: 2rem;
	}
</style>

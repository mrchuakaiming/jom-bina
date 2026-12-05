<script lang="ts">
	/**
	 * Sign-in page where users sign in with email and password.
	 */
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
	/* UI data                                                                    */
	/* -------------------------------------------------------------------------- */

	const errorMessage = $derived(form?.error ?? data.error);
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Sign in</title>
</svelte:head>

<section class="auth-page" aria-labelledby="sign-in-title">
	<h1 id="sign-in-title">Sign in</h1>
	<p class="auth-page__intro">Sign in with your email address and password.</p>

	{#if errorMessage}
		<p class="auth-message auth-message--error" role="alert">{errorMessage}</p>
	{/if}

	<form class="auth-form" method="POST">
		<input type="hidden" name="redirectTo" value={data.redirectTo} />
		<div class="auth-form__field">
			<label class="auth-form__label" for="email">Email address</label>
			<input
				class="auth-form__input"
				id="email"
				name="email"
				type="email"
				autocomplete="email"
				required
				value={form?.email ?? ''}
			/>
		</div>

		<div class="auth-form__field">
			<label class="auth-form__label" for="password">Password</label>
			<input
				class="auth-form__input"
				id="password"
				name="password"
				type="password"
				autocomplete="current-password"
				required
			/>
		</div>

		<button class="auth-form__button" type="submit">Sign in</button>
	</form>

	<p class="auth-page__alt">
		<a href="/auth/forgot-password">Forgot password?</a>
	</p>

	<p class="auth-page__alt">
		Do not have an account? <a href="/auth/register">Register</a>
	</p>
</section>

<style>
	.auth-message {
		padding: 0.875rem 1rem;
		border-radius: var(--radius);
		border: 1px solid var(--color-border);
	}

	.auth-message--error {
		background: #fef2f2;
		border-color: #fecaca;
	}

	.auth-form {
		display: grid;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.auth-form__field {
		display: grid;
		gap: 0.375rem;
	}

	.auth-form__label {
		font-weight: 600;
	}

	.auth-form__input {
		width: 100%;
		padding: 0.75rem 0.875rem;
		border: 1px solid #9aa5b1;
		border-radius: 0.5rem;
		font: inherit;
		color: inherit;
		background: #ffffff;
	}

	.auth-form__button {
		width: 100%;
		padding: 0.75rem 1rem;
		border: 0;
		border-radius: 0.5rem;
		background: var(--color-accent-strong);
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.auth-form__button:hover {
		background: var(--color-accent);
	}
</style>

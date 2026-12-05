<script lang="ts">
	/**
	 * Forgot-password page where users request a password reset email.
	 */
	import type { ActionData } from './$types';

	interface Props {
		form: ActionData;
	}

	let { form }: Props = $props();
</script>

<svelte:head>
	<title>Warisan | Forgot password</title>
</svelte:head>

<section class="auth-page" aria-labelledby="forgot-password-title">
	<h1 id="forgot-password-title">Forgot password</h1>
	<p class="auth-page__intro">Enter your email address and we will send you a password reset link.</p>

	{#if form?.success}
		<p class="auth-message auth-message--success" role="status">
			Check your email for a password reset link. If you do not see it, check your spam folder.
		</p>
	{/if}

	{#if form?.error}
		<p class="auth-message auth-message--error" role="alert">{form.error}</p>
	{/if}

	<form class="auth-form" method="POST">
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

		<button class="auth-form__button" type="submit">Send reset link</button>
	</form>

	<p class="auth-page__alt">
		<a href="/auth/sign-in">Back to sign in</a>
	</p>
</section>

<style>
	.auth-message { padding: 0.875rem 1rem; border-radius: var(--radius); border: 1px solid var(--color-border); }
	.auth-message--success { background: #ecfdf5; border-color: #a7f3d0; }
	.auth-message--error { background: #fef2f2; border-color: #fecaca; }
	.auth-form { display: grid; gap: 1rem; margin-top: 1.5rem; }
	.auth-form__field { display: grid; gap: 0.375rem; }
	.auth-form__label { font-weight: 600; }
	.auth-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #ffffff; }
	.auth-form__button { width: 100%; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #ffffff; font: inherit; font-weight: 600; cursor: pointer; }
	.auth-form__button:hover { background: var(--color-accent); }
</style>

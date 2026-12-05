<script lang="ts">
	/**
	 * Reset-password page where users set a new password after clicking the email link.
	 */
	import type { ActionData } from './$types';

	interface Props {
		form: ActionData;
	}

	let { form }: Props = $props();
</script>

<svelte:head>
	<title>Warisan | Reset password</title>
</svelte:head>

<section class="auth-page" aria-labelledby="reset-password-title">
	<h1 id="reset-password-title">Reset password</h1>
	<p class="auth-page__intro">Enter a new password for your account.</p>

	{#if form?.success}
		<p class="auth-message auth-message--success" role="status">
			Your password has been updated. You can now <a href="/">continue to the website</a>.
		</p>
	{/if}

	{#if form?.error}
		<p class="auth-message auth-message--error" role="alert">{form.error}</p>
	{/if}

	<form class="auth-form" method="POST">
		<div class="auth-form__field">
			<label class="auth-form__label" for="password">New password</label>
			<input
				class="auth-form__input"
				id="password"
				name="password"
				type="password"
				autocomplete="new-password"
				minlength="8"
				required
			/>
			<p class="auth-form__hint">Use at least 8 characters.</p>
		</div>

		<div class="auth-form__field">
			<label class="auth-form__label" for="confirmPassword">Confirm new password</label>
			<input
				class="auth-form__input"
				id="confirmPassword"
				name="confirmPassword"
				type="password"
				autocomplete="new-password"
				minlength="8"
				required
			/>
		</div>

		<button class="auth-form__button" type="submit">Update password</button>
	</form>
</section>

<style>
	.auth-message { padding: 0.875rem 1rem; border-radius: var(--radius); border: 1px solid var(--color-border); }
	.auth-message--success { background: #ecfdf5; border-color: #a7f3d0; }
	.auth-message--error { background: #fef2f2; border-color: #fecaca; }
	.auth-form { display: grid; gap: 1rem; margin-top: 1.5rem; }
	.auth-form__field { display: grid; gap: 0.375rem; }
	.auth-form__label { font-weight: 600; }
	.auth-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #ffffff; }
	.auth-form__hint { margin: 0; font-size: 0.9rem; color: var(--color-muted); }
	.auth-form__button { width: 100%; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #ffffff; font: inherit; font-weight: 600; cursor: pointer; }
	.auth-form__button:hover { background: var(--color-accent); }
</style>

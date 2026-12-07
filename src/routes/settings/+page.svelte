<script lang="ts">
	/**
	 * Account settings page with profile details and password reset link.
	 */
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
</script>

<svelte:head>
	<title>Warisan | Settings</title>
</svelte:head>

<section class="settings-page" aria-labelledby="settings-title">
	<h1 id="settings-title">Settings</h1>
	<p class="settings-page__intro">Manage your account details and password.</p>

	<section class="settings-card" aria-labelledby="account-details-title">
		<h2 id="account-details-title">Account details</h2>
		<dl class="settings-details">
			<div>
				<dt>Name</dt>
				<dd>{data.name || 'Not set'}</dd>
			</div>
			<div>
				<dt>Email</dt>
				<dd>{data.email}</dd>
			</div>
			<div>
				<dt>Account type</dt>
				<dd>{data.accountType}</dd>
			</div>
			{#if data.communityName}
				<div>
					<dt>Represented community</dt>
					<dd>{data.communityName}</dd>
				</div>
			{/if}
			{#if data.organisationName}
				<div>
					<dt>Represented organisation</dt>
					<dd>{data.organisationName}</dd>
				</div>
			{/if}
		</dl>
	</section>

	<section class="settings-card" aria-labelledby="password-title">
		<h2 id="password-title">Password</h2>
		<p class="settings-card__text">Need to change your password? Use the password reset page.</p>
		<a class="settings-button" href="/auth/reset-password">Reset password</a>
	</section>
</section>

<style>
	.settings-page { display: grid; gap: 1.5rem; width: 100%; }
	.settings-page__intro { margin: 0; color: var(--color-muted); }
	.settings-card { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; width: 100%; }
	.settings-card__text { color: var(--color-muted); }
	.settings-details { margin: 0; display: grid; gap: 0.75rem; }
	.settings-details dt { font-weight: 600; }
	.settings-details dd { margin: 0.25rem 0 0; color: var(--color-muted); }
	.settings-button { display: inline-block; margin-top: 0.5rem; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #ffffff; font: inherit; font-weight: 600; text-decoration: none; }
	.settings-button:hover { background: var(--color-accent); color: #ffffff; }
</style>

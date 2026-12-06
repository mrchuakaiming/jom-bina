<script lang="ts">
	/**
	 * Shared application shell with the site header, primary navigation, content area,
	 * and footer used by all pages.
	 */
	import type { Snippet } from 'svelte';

	/* -------------------------------------------------------------------------- */
	/* Types                                                                      */
	/* -------------------------------------------------------------------------- */

	interface NavLink {
		href: string;
		label: string;
	}

	interface Props {
		children: Snippet;
		isSignedIn?: boolean;
		isSteward?: boolean;
	}

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	let { children, isSignedIn = false, isSteward = false }: Props = $props();

	/* -------------------------------------------------------------------------- */
	/* UI data                                                                    */
	/* ------------------------------------------------------------------------ */

	const navLinks: NavLink[] = [
		{ href: '/communities', label: 'Communities' },
		{ href: '/calendar', label: 'Calendar' },
		{ href: '/passport', label: 'Passport' },
		{ href: '/marketplace', label: 'Marketplace' },
		{ href: '/activities', label: 'Donation Drives' },
		{ href: '/settings', label: 'Settings' }
	];

	// Steward management lives outside the public navigation and is shown only
	// to profiles carrying the steward role from the trusted server session.
	const stewardNavLinks: NavLink[] = [
		{ href: '/steward/products', label: 'Manage products' },
		{ href: '/steward/festivals', label: 'Manage festivals' }
	];
</script>

<!-- UI --------------------------------------------------------------------- -->
<div class="app-shell">
	<a class="skip-link" href="#main-content">Skip to main content</a>
	<header class="site-header">
		<div class="site-header__inner">
			<a class="site-brand" href="/" aria-label="Warisan home">
				<span class="site-brand__title">Warisan</span>
				<span class="site-brand__subtitle">Discover Indigenous cultures in Malaysia</span>
			</a>
			<nav class="site-nav" aria-label="Primary">
				<ul class="site-nav__list">
					{#if isSignedIn}
						{#each navLinks as navLink (navLink.href)}
							<li>
								<a class="site-nav__link" href={navLink.href}>{navLink.label}</a>
							</li>
						{/each}
						{#if isSteward}
							{#each stewardNavLinks as stewardNavLink (stewardNavLink.href)}
								<li>
									<a class="site-nav__link" href={stewardNavLink.href}>{stewardNavLink.label}</a>
								</li>
							{/each}
						{/if}
						<li>
							<form method="POST" action="/auth/sign-out">
								<button class="site-nav__button" type="submit">Sign out</button>
							</form>
						</li>
					{/if}
				</ul>
			</nav>
		</div>
	</header>

	<main id="main-content" class="site-main">
		{@render children()}
	</main>

	<footer class="site-footer">
		<div class="site-footer__inner">
			<p class="site-footer__title">Warisan</p>
			<p class="site-footer__text">
				A community-led space to learn, celebrate, and support Indigenous communities in Malaysia.
			</p>
		</div>
	</footer>
</div>

<style>
	.app-shell {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	.skip-link {
		position: absolute;
		left: -999px;
		top: 0.5rem;
		padding: 0.75rem 1rem;
		background: var(--color-surface);
		border: 2px solid var(--color-focus);
		border-radius: 0.5rem;
		z-index: 100;
	}

	.skip-link:focus {
		left: 0.5rem;
	}

	.site-header {
		background: var(--color-surface);
		border-bottom: 1px solid var(--color-border);
		box-shadow: var(--shadow);
	}

	.site-header__inner,
	.site-footer__inner {
		width: min(100% - 2rem, var(--max-width));
		margin: 0 auto;
	}

	.site-header__inner {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 0;
	}

	.site-brand {
		display: inline-flex;
		flex-direction: column;
		text-decoration: none;
		color: inherit;
	}

	.site-brand__title {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--color-accent-strong);
	}

	.site-brand__subtitle {
		font-size: 0.95rem;
		color: var(--color-muted);
	}

	.site-nav__list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.site-nav__link {
		display: inline-block;
		padding: 0.5rem 0.25rem;
		font-weight: 600;
		text-decoration: none;
	}

	.site-nav__link:hover,
	.site-nav__link:focus-visible {
		text-decoration: underline;
	}

	.site-nav__button {
		padding: 0.5rem 0.25rem;
		border: 0;
		background: none;
		color: var(--color-accent-strong);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.site-nav__button:hover,
	.site-nav__button:focus-visible {
		text-decoration: underline;
	}

	.site-main {
		flex: 1;
	}

	.site-footer {
		margin-top: auto;
		background: #efe7d8;
		border-top: 1px solid var(--color-border);
	}

	.site-footer__inner {
		padding: 1.5rem 0 2rem;
	}

	.site-footer__title {
		font-weight: 700;
		margin-bottom: 0.25rem;
	}

	.site-footer__text {
		margin: 0;
		color: var(--color-muted);
		max-width: 40rem;
	}

	@media (max-width: 40rem) {
		.site-header__inner {
			align-items: flex-start;
		}

		.site-nav__list {
			flex-direction: column;
			gap: 0.25rem;
		}

		.site-nav__link {
			padding: 0.5rem 0;
		}
	}
</style>

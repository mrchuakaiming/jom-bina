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
		role?: 'user' | 'steward' | 'ngo' | 'admin' | null;
	}

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	let { children, isSignedIn = false, role = null }: Props = $props();

	/* -------------------------------------------------------------------------- */
	/* UI data                                                                    */
	/* -------------------------------------------------------------------------- */
	/* UI data                                                                     */
	/* -------------------------------------------------------------------------- */

	const navLinks = $derived.by((): NavLink[] => {
		if (!isSignedIn) {
			return [];
		}

		const links: NavLink[] = [
			{ href: '/calendar', label: 'Calendar' }
		];

		// Personal passport is only for user and steward accounts.
		if (role === 'user' || role === 'steward') {
			links.push({ href: '/passport', label: 'Passport' });
			links.push({ href: '/passport/missions', label: 'Missions' });
		}

		// Applying to be a steward is a user-account step; stewards are already one.
		if (role === 'user') {
			links.push({ href: '/steward/apply', label: 'Apply to be a steward' });
		}

		links.push({ href: '/marketplace', label: 'Marketplace' });
		links.push({ href: '/activities', label: 'Donation Drives' });

		if (role === 'steward') {
			links.push({ href: '/steward', label: 'Steward Dashboard' });
			links.push({ href: '/steward/products', label: 'Manage products' });
			links.push({ href: '/steward/festivals', label: 'Manage festivals' });
		}

		if (role === 'admin') {
			links.push({ href: '/admin', label: 'Admin Dashboard' });
		}

		links.push({ href: '/settings', label: 'Settings' });
		return links;
	});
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

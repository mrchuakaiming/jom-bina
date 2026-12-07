<!--
  @file Home page introducing the Warisan platform.
-->

<svelte:head>
	<title>Warisan | Home</title>
</svelte:head>

<!-- UI --------------------------------------------------------------------- -->
<section class="home" aria-labelledby="home-title">
	<div class="hero">
		<p class="hero__eyebrow">Jom Bina · Community-led heritage</p>
		<h1 class="hero__title" id="home-title">Discover Indigenous cultures in Malaysia</h1>
		<p class="hero__lead">
			Warisan is a community-led space to learn about Indigenous communities, celebrate
			festivals, collect learning stamps, explore a mock marketplace, and support donation
			drives — built with the communities, for the communities.
		</p>
	</div>

	<div class="features">
		<h2 class="features__heading">What you can do here</h2>
		<ul class="features__grid">
			<li class="card">
				<p class="card__icon" aria-hidden="true">📅</p>
				<h2 class="card__title">Festival calendar</h2>
				<p class="card__text">
					Browse celebrations by month or season, learn how they are honoured, and suggest
					ones you know.
				</p>
			</li>
			<li class="card">
				<p class="card__icon" aria-hidden="true">🛂</p>
				<h2 class="card__title">Learning passport</h2>
				<p class="card__text">
					Complete community missions, collect stamps from stewards, and track your
					journey.
				</p>
			</li>
			<li class="card">
				<p class="card__icon" aria-hidden="true">🧺</p>
				<h2 class="card__title">Marketplace</h2>
				<p class="card__text">
					Discover community-made products and the stories behind them. Demo only — no
					payments.
				</p>
			</li>
			<li class="card">
				<p class="card__icon" aria-hidden="true">🤝</p>
				<h2 class="card__title">Donation drives</h2>
				<p class="card__text">
					Find NGO-organised initiatives and join them to show your support. No money is
					collected here.
				</p>
			</li>
		</ul>
	</div>
</section>

<style>
	.home {
		display: grid;
		gap: 2.5rem;
	}

	/* Full-width hero within the page area. */
	.hero {
		background: linear-gradient(160deg, #0b5a54 0%, #115e59 55%, #0f766e 100%);
		color: var(--color-surface);
		border-radius: 0 0 var(--radius) var(--radius);
		padding: 3.5rem clamp(1.5rem, 5vw, 4rem);
	}

	.hero__eyebrow {
		display: inline-block;
		margin: 0 0 1rem;
		padding: 0.3rem 0.85rem;
		border: 1px solid rgba(255, 253, 250, 0.45);
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #d3ece8;
	}

	.hero__title {
		margin: 0 0 1rem;
		font-size: clamp(2rem, 4.5vw, 3.25rem);
		line-height: 1.15;
		font-weight: 800;
		max-width: 18ch;
	}

	.hero__lead {
		margin: 0;
		font-size: clamp(1rem, 2vw, 1.2rem);
		max-width: 52ch;
		color: #e6f2ef;
	}

	/* Feature cards for the four main areas. */
	.features__heading {
		margin: 0 0 1.25rem;
		font-size: 1.5rem;
	}

	.features__grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 1.25rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.card {
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
		padding: 1.5rem;
	}

	.card__icon {
		font-size: 1.6rem;
		margin: 0 0 0.6rem;
	}

	.card__title {
		margin: 0 0 0.5rem;
		font-size: 1.1rem;
		color: var(--color-accent-strong);
	}

	.card__text {
		margin: 0;
		color: var(--color-muted);
		font-size: 0.95rem;
	}

	@media (max-width: 640px) {
		.hero {
			padding: 2.5rem 1.5rem;
		}
	}
</style>

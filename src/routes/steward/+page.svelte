<script lang="ts">
	/**
	 * Steward dashboard with links to steward tasks.
	 */
</script>

<svelte:head>
	<title>Warisan | Steward Dashboard</title>
</svelte:head>

<section class="steward-dashboard" aria-labelledby="steward-dashboard-title">
	<h1 id="steward-dashboard-title">Steward Dashboard</h1>
	<p class="steward-dashboard__intro">
		Manage your steward tasks. You can award mission stamps, create missions, check review feedback, and manage products for your community.
	</p>

	<nav class="steward-dashboard__nav" aria-label="Steward dashboard pages">
		<a class="steward-dashboard__card" href="/steward/award-stamp">
			<h2 class="steward-dashboard__card-title">Award a stamp</h2>
			<p class="steward-dashboard__card-text">Scan or enter a user's passport token and award a mission stamp.</p>
		</a>

		<a class="steward-dashboard__card" href="/steward/missions">
			<h2 class="steward-dashboard__card-title">Create a mission</h2>
			<p class="steward-dashboard__card-text">Create a mission for your community and send it for admin review.</p>
		</a>

		<a class="steward-dashboard__card" href="/steward/missions/submitted">
			<h2 class="steward-dashboard__card-title">Submitted missions</h2>
			<p class="steward-dashboard__card-text">See whether your missions were approved or rejected, and read admin comments.</p>
		</a>

		<a class="steward-dashboard__card" href="/steward/products">
			<h2 class="steward-dashboard__card-title">Manage products</h2>
			<p class="steward-dashboard__card-text">Add or update products for your linked community.</p>
		</a>
	</nav>
</section>

<style>
	.steward-dashboard { display: grid; gap: 1.5rem; }
	.steward-dashboard__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.steward-dashboard__nav { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }
	.steward-dashboard__card { display: block; padding: 1.25rem; background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); text-decoration: none; color: inherit; }
	.steward-dashboard__card:hover { border-color: var(--color-accent); }
	.steward-dashboard__card-title { margin: 0 0 0.5rem; color: var(--color-accent-strong); }
	.steward-dashboard__card-text { margin: 0; color: var(--color-muted); }
</style>

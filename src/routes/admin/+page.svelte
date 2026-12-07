<script lang="ts">
	/**
	 * Admin dashboard with links to approval tasks.
	 */
</script>

<svelte:head>
	<title>Warisan | Admin Dashboard</title>
</svelte:head>

<section class="admin-dashboard" aria-labelledby="admin-dashboard-title">
	<h1 id="admin-dashboard-title">Admin Dashboard</h1>
	<p class="admin-dashboard__intro">
		Review submissions that need admin approval before they become visible to users.
	</p>

	<nav class="admin-dashboard__nav" aria-label="Admin dashboard pages">
		<a class="admin-dashboard__card" href="/admin/steward-applications">
			<h2 class="admin-dashboard__card-title">Steward applications</h2>
			<p class="admin-dashboard__card-text">Review users who applied to become stewards; approving promotes the account.</p>
		</a>
		<a class="admin-dashboard__card" href="/admin/missions">
			<h2 class="admin-dashboard__card-title">Mission approvals</h2>
			<p class="admin-dashboard__card-text">Review steward-submitted missions and approve or reject them; approved missions become visible to users.</p>
		</a>
		<a class="admin-dashboard__card" href="/admin/products">
			<h2 class="admin-dashboard__card-title">Product approvals</h2>
			<p class="admin-dashboard__card-text">Review steward-submitted products and pending edits, then approve or reject them.</p>
		</a>
	</nav>
</section>

<style>
	.admin-dashboard { display: grid; gap: 1.5rem; }
	.admin-dashboard__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.admin-dashboard__nav { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }
	.admin-dashboard__card { display: block; padding: 1.25rem; background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); text-decoration: none; color: inherit; }
	.admin-dashboard__card:hover { border-color: var(--color-accent); }
	.admin-dashboard__card-title { margin: 0 0 0.5rem; color: var(--color-accent-strong); }
	.admin-dashboard__card-text { margin: 0; color: var(--color-muted); }
</style>

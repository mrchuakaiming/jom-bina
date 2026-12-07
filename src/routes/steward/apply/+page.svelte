<script lang="ts">
	/**
	 * Steward application dashboard linking to the application form and status.
	 */
</script>

<svelte:head>
	<title>Warisan | Apply to Be a Steward</title>
</svelte:head>

<section class="apply-dashboard" aria-labelledby="apply-dashboard-title">
	<p class="apply-dashboard__back"><a href="/">Back to Home</a></p>
	<h1 id="apply-dashboard-title">Apply to be a steward</h1>
	<p class="apply-dashboard__intro">
		Stewards represent one community: they create missions and festivals, award passport stamps,
		and manage products. Start a new application or check the status of the ones you submitted.
	</p>

	<nav class="apply-dashboard__nav" aria-label="Steward application pages">
		<a class="apply-dashboard__card" href="/steward/apply/new">
			<h2 class="apply-dashboard__card-title">New application</h2>
			<p class="apply-dashboard__card-text">
				Choose the community you want to represent and write your statement of connection.
			</p>
		</a>
		<a class="apply-dashboard__card" href="/steward/apply/submitted">
			<h2 class="apply-dashboard__card-title">Your applications</h2>
			<p class="apply-dashboard__card-text">
				See whether your applications are waiting for review, approved, or rejected, and read
				admin comments.
			</p>
		</a>
	</nav>
</section>

<style>
	.apply-dashboard { display: grid; gap: 1.5rem; }
	.apply-dashboard__back { margin: 0; }
	.apply-dashboard__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.apply-dashboard__nav { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }
	.apply-dashboard__card { display: block; padding: 1.25rem; background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); text-decoration: none; color: inherit; }
	.apply-dashboard__card:hover { border-color: var(--color-accent); }
	.apply-dashboard__card-title { margin: 0 0 0.5rem; color: var(--color-accent-strong); }
	.apply-dashboard__card-text { margin: 0; color: var(--color-muted); }
</style>

<!--
  @file Admin page for verifying pending donation drive submissions.
-->

<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Verify donation drives</title>
</svelte:head>

<section aria-labelledby="verify-title">
	<h1 id="verify-title">Verify donation drives</h1>
	<p>Review submissions from NGO organisations. Approved drives appear publicly; rejected drives stay unpublished.</p>

	{#if form?.error}
		<p class="verify-message verify-message--error" role="alert">{form.error}</p>
	{:else if form?.actionSuccess}
		<p class="verify-message" role="status">{form.actionSuccess}</p>
	{/if}

	{#if data.hasError}
		<p class="verify-message verify-message--error" role="alert">
			We could not load the pending donation drives. Please try again.
		</p>
	{:else}
		<section aria-labelledby="pending-heading">
			<h2 id="pending-heading">Pending verification</h2>
			{#if data.pendingDrives.length === 0}
				<p class="verify-empty">There are no donation drives waiting for verification.</p>
			{:else}
				<ul class="verify-list">
					{#each data.pendingDrives as drive (drive.id)}
						<li class="verify-item">
							<h3>{drive.title}</h3>
							<p class="verify-item__meta">
								Organised by {drive.organisationName ?? 'an unlisted organisation'} ·
								Community: {drive.communityName ?? 'unlisted'} ·
								{#if drive.eventDate}
									<time datetime={drive.eventDate}>{drive.eventDate}</time>
								{:else}
									No date
								{/if}
								·
								{drive.location ?? 'No location'}
							</p>
							<p><strong>Goal:</strong> {drive.goal}</p>
							<p><strong>Impact:</strong> {drive.impactExplanation}</p>
							<p><strong>Joining instructions:</strong> {drive.joiningInstructions}</p>
							<div class="verify-item__actions">
								<form method="POST" action="?/approve&id={drive.id}">
									<button class="verify-button verify-button--approve" type="submit">Approve</button>
								</form>
								<form method="POST" action="?/reject&id={drive.id}">
									<button class="verify-button verify-button--reject" type="submit">Reject</button>
								</form>
								<form
									method="POST"
									action="?/delete&id={drive.id}"
									onsubmit={(submitEvent) => {
										if (!confirm('Delete this donation drive and its participation records?')) {
											submitEvent.preventDefault();
										}
									}}
								>
									<button class="verify-button verify-button--delete" type="submit">Delete</button>
								</form>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section aria-labelledby="rejected-heading">
			<h2 id="rejected-heading">Rejected submissions</h2>
			{#if data.rejectedDrives.length === 0}
				<p class="verify-empty">There are no rejected donation drives.</p>
			{:else}
				<ul class="verify-list">
					{#each data.rejectedDrives as drive (drive.id)}
						<li class="verify-item">
							<h3>{drive.title}</h3>
							<p class="verify-item__meta">
								Organised by {drive.organisationName ?? 'an unlisted organisation'} ·
								Community: {drive.communityName ?? 'unlisted'}
							</p>
							<p class="verify-item__meta">
								Rejected drives stay unpublished and are shown here for record only.
							</p>
							<div class="verify-item__actions">
								<form
									method="POST"
									action="?/delete&id={drive.id}"
									onsubmit={(submitEvent) => {
										if (!confirm('Delete this donation drive and its participation records?')) {
											submitEvent.preventDefault();
										}
									}}
								>
									<button class="verify-button verify-button--delete" type="submit">Delete</button>
								</form>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
</section>

<style>
	.verify-message {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.verify-message--error {
		background: #fef2f2;
		border-color: #fecaca;
	}

	.verify-empty {
		padding: 1.5rem;
		background: var(--color-surface);
		border: 1px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
	}

	.verify-list {
		list-style: none;
		margin: 1.5rem 0 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}

	.verify-item {
		padding: 1.25rem 1.5rem;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		box-shadow: var(--shadow);
	}

	.verify-item h3 {
		margin: 0 0 0.25rem;
		font-size: 1.125rem;
	}

	.verify-item__meta {
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.verify-item__actions {
		display: flex;
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.verify-button {
		padding: 0.6rem 1.1rem;
		border: 0;
		border-radius: 0.5rem;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.verify-button--approve {
		background: var(--color-accent-strong);
		color: #ffffff;
	}

	.verify-button--approve:hover {
		background: var(--color-accent);
	}

	.verify-button--reject {
		background: #b91c1c;
		color: #ffffff;
	}

	.verify-button--delete {
		background: #6b7280;
		color: #ffffff;
	}

	.verify-button--delete:hover {
		background: #4b5563;
	}

	.verify-button--reject:hover {
		background: #991b1b;
	}
</style>

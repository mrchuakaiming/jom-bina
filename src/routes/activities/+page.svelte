<!--
  @file Donation drives listing page.
-->

<script lang="ts">
	import type { PageProps } from './$types';
	import DriveCard from '#lib/components/drives/DriveCard.svelte';
	import type { DonationDrive } from '#lib/server/activities.js';

	interface Props {
		data: PageProps['data'];
		form: PageProps['form'];
	}

	let { data, form }: Props = $props();

	const canManage = $derived(
		data.profile?.role === 'ngo' && data.profile.organisationId !== null
	);
	const canVerify = $derived(data.profile?.role === 'admin');
	const isAdmin = $derived(data.profile?.role === 'admin');
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Donation Drives</title>
</svelte:head>

<section aria-labelledby="activities-title">
	<h1 id="activities-title">Donation Drives</h1>
	<p>
		Community-led initiatives organised by verified NGO organisations. This is a demo; no money is
		collected through this website.
	</p>

	{#if form?.deleteError}
		<p class="activities-message activities-message--error" role="alert">{form.deleteError}</p>
	{:else if form?.deleteSuccess}
		<p class="activities-message" role="status">{form.deleteSuccess}</p>
	{/if}

	{#if canManage}
		<p><a href="/activities/new">New donation drive</a></p>
	{/if}

	{#if canVerify}
		<p><a href="/activities/verify">Verify pending donation drives</a></p>
	{/if}

	{#if data.drives.length === 0}
		<p class="activities-empty">
			There are no published donation drives right now. Please check back later.
		</p>
	{:else}
		<ul class="activities-list">
			{#each data.drives as drive (drive.id)}
				<li>
					<DriveCard drive={drive satisfies DonationDrive}>
						{#snippet badge()}
							{#if isAdmin}
								<span class="activities-count" data-count={drive.id}>
									Participants: {data.participationCounts[drive.id] ?? 0}
								</span>
							{/if}
						{/snippet}
						{#snippet actions()}
							{#if isAdmin}
								<form
									class="activities-delete"
									method="POST"
									action="?/delete&id={drive.id}"
									onsubmit={(submitEvent) => {
										if (!confirm('Delete this donation drive and its participation records?')) {
											submitEvent.preventDefault();
										}
									}}
								>
									<button class="activities-delete__button" type="submit">Delete</button>
								</form>
							{/if}
						{/snippet}
					</DriveCard>
				</li>
			{/each}
		</ul>
	{/if}

	{#if canManage && data.ownSubmissions.length > 0}
		<section aria-labelledby="own-submissions-title" class="activities-submissions">
			<h2 id="own-submissions-title">Your organisation's submissions</h2>
			<p class="activities-submissions__hint">
				Pending and rejected submissions are only visible to your organisation until an
				administrator approves them. The participant count shows how many people have joined each
				drive.
			</p>
			<ul class="activities-list">
				{#each data.ownSubmissions as drive (drive.id)}
					<li>
						<DriveCard drive={drive satisfies DonationDrive}>
							{#snippet badge()}
								<span
									class="activities-status activities-status--{drive.status}"
									data-status={drive.status}
								>
									{drive.status === 'pending'
										? 'Pending verification'
										: drive.status === 'rejected'
											? 'Rejected — not public'
											: 'Approved'}
								</span>
								<span class="activities-count" data-count={drive.id}>
									Participants: {data.participationCounts[drive.id] ?? 0}
								</span>
							{/snippet}
						</DriveCard>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</section>

<style>
	.activities-empty {
		padding: 1.5rem;
		background: var(--color-surface);
		border: 1px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-muted);
	}

	.activities-list {
		list-style: none;
		margin: 1.5rem 0 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}

	.activities-submissions {
		margin-top: 2.5rem;
	}

	.activities-submissions__hint {
		color: var(--color-muted);
		font-size: 0.9rem;
	}

	.activities-message {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.activities-message--error {
		background: #fef2f2;
		border-color: #fecaca;
	}

	.activities-delete {
		margin-top: 0.75rem;
	}

	.activities-delete__button {
		padding: 0.5rem 1rem;
		border: 0;
		border-radius: 0.5rem;
		background: #6b7280;
		color: #ffffff;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.activities-delete__button:hover {
		background: #4b5563;
	}

	.activities-status {
		display: inline-block;
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 600;
	}

	.activities-status--pending {
		background: #fef3c7;
		color: #92400e;
	}

	.activities-status--rejected {
		background: #fee2e2;
		color: #991b1b;
	}

	.activities-count {
		display: inline-block;
		margin-left: 0.5rem;
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 600;
		background: #e0f2fe;
		color: #075985;
	}

	.activities-status--approved {
		background: #d1fae5;
		color: #065f46;
	}
</style>

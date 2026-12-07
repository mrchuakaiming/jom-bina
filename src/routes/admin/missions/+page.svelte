<script lang="ts">
	/**
	 * Admin page for managing missions: reviewing submissions and suggestions,
	 * editing any mission, and deleting missions with their stamps and progress.
	 */
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const statusLabels: Record<string, string> = {
		pending: 'Pending review',
		approved: 'Approved',
		rejected: 'Rejected',
	};

	const pendingSuggestionMissions = $derived(
		data.missions.filter((mission) => mission.suggestion?.status === 'pending'),
	);
</script>

<svelte:head>
	<title>Warisan | Mission Management</title>
</svelte:head>

<section class="admin-page" aria-labelledby="mission-management-title">
	<p class="admin-page__back"><a href="/admin">Back to Admin Dashboard</a></p>
	<h1 id="mission-management-title">Mission management</h1>
	<p class="admin-page__intro">
		Review, edit, or delete missions from every community. Editing applies your changes immediately
		and keeps the mission's current status; deleting removes the mission together with its earned
		stamps and progress records. When rejecting a mission or a steward suggestion, add a reason so
		the steward knows what to fix.
	</p>

	{#if form?.message}
		<p class="admin-message" class:admin-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	<section class="admin-suggestions" aria-labelledby="mission-suggestion-title">
		<h2 id="mission-suggestion-title">Pending mission suggestions</h2>
		<p class="admin-page__intro">
			Stewards cannot change a mission directly: approving their suggestion is what applies it.
			Approving an edit replaces the mission content and marks the mission approved; approving a
			deletion removes the mission with its stamps and progress records.
		</p>

		{#if pendingSuggestionMissions.length === 0}
			<p class="admin-empty">No mission suggestions are waiting for review.</p>
		{:else}
			<ul class="review-list">
				{#each pendingSuggestionMissions as mission (mission.id)}
					{@const suggestion = mission.suggestion}
					<li class="review-card review-card--suggestion">
						<p class="review-card__kind">
							{suggestion?.kind === 'delete' ? 'Suggested deletion' : 'Suggested edit'}
						</p>
						<p class="review-card__community">{mission.communityName}</p>
						<h3 class="review-card__title">{mission.title}</h3>
						<p class="review-card__description">
							Current status: {statusLabels[mission.status] ?? mission.status}
						</p>

						{#if suggestion?.kind === 'edit'}
							<dl class="review-card__details">
								<div>
									<dt>Suggested title</dt>
									<dd>{suggestion.title}</dd>
								</div>
								<div>
									<dt>Suggested type</dt>
									<dd>{suggestion.missionType}</dd>
								</div>
								<div>
									<dt>Suggested description</dt>
									<dd>{suggestion.description}</dd>
								</div>
								<div>
									<dt>Suggested how to complete</dt>
									<dd>{suggestion.completionCriteria}</dd>
								</div>
								<div>
									<dt>Suggested stamp label</dt>
									<dd>{suggestion.stampLabel}</dd>
								</div>
							</dl>
						{:else}
							<p class="review-card__description">
								The steward suggests removing this mission together with its progress records and stamps.
							</p>
						{/if}

						<form method="POST" action="?/reviewSuggestion" use:enhance class="review-card__form">
							<input type="hidden" name="missionId" value={mission.id} />
							<label class="review-card__field">
								<span>Reason for the steward (required if rejecting)</span>
								<textarea
									name="rejectionReason"
									class="review-card__input"
									rows="3"
									placeholder="Explain why this suggestion is rejected"
								></textarea>
							</label>
							<div class="review-card__actions">
								<button type="submit" name="decision" value="approved" class="admin-button">
									Approve {suggestion?.kind === 'delete' ? 'deletion' : 'edit'}
								</button>
								<button type="submit" name="decision" value="rejected" class="admin-button admin-button--secondary">
									Reject suggestion
								</button>
							</div>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<h2 class="admin-page__section-title">All missions</h2>
	{#if data.missions.length === 0}
		<p class="admin-empty">No missions have been submitted yet.</p>
	{:else}
		<ul class="review-list">
			{#each data.missions as mission (mission.id)}
				<li class="review-card">
					<p class="review-card__kind">{statusLabels[mission.status] ?? mission.status}</p>
					<p class="review-card__community">{mission.communityName}</p>
					<h2 class="review-card__title">{mission.title}</h2>
					<p class="review-card__description">{mission.description}</p>
					<dl class="review-card__details">
						<div>
							<dt>Type</dt>
							<dd>{mission.missionType}</dd>
						</div>
						<div>
							<dt>How to complete</dt>
							<dd>{mission.completionCriteria}</dd>
						</div>
						<div>
							<dt>Stamp</dt>
							<dd>{mission.stampLabel}</dd>
						</div>
					</dl>

					{#if mission.status === 'pending'}
						<form method="POST" action="?/review" use:enhance class="review-card__form">
							<input type="hidden" name="missionId" value={mission.id} />
							<label class="review-card__field">
								<span>Comment for steward (required if rejecting)</span>
								<textarea name="reviewComment" class="review-card__input" rows="3" placeholder="Explain why this mission is rejected or what to improve"></textarea>
							</label>
							<div class="review-card__actions">
								<button type="submit" name="decision" value="approved" class="admin-button">Approve</button>
								<button type="submit" name="decision" value="rejected" class="admin-button admin-button--secondary">Reject</button>
							</div>
						</form>
					{/if}

					<details class="review-card__edit">
						<summary>Edit mission</summary>
						<form method="POST" action="?/edit" use:enhance class="review-card__form">
							<input type="hidden" name="missionId" value={mission.id} />
							<label class="review-card__field">
								<span>Title</span>
								<input class="review-card__input" type="text" name="title" value={mission.title} required />
							</label>
							<label class="review-card__field">
								<span>Mission type</span>
								<select class="review-card__input" name="missionType" required>
									{#each data.missionTypes as missionType (missionType.value)}
										<option value={missionType.value} selected={missionType.value === mission.missionType}>
											{missionType.label}
										</option>
									{/each}
								</select>
							</label>
							<label class="review-card__field">
								<span>Description</span>
								<textarea class="review-card__input" name="description" rows="3" required>{mission.description}</textarea>
							</label>
							<label class="review-card__field">
								<span>How to complete</span>
								<textarea class="review-card__input" name="completionCriteria" rows="3" required>{mission.completionCriteria}</textarea>
							</label>
							<label class="review-card__field">
								<span>Stamp label</span>
								<input class="review-card__input" type="text" name="stampLabel" value={mission.stampLabel} required />
							</label>
							<div class="review-card__actions">
								<button type="submit" class="admin-button admin-button--secondary">Save changes</button>
							</div>
						</form>
					</details>

					<form
						method="POST"
						action="?/delete&id={mission.id}"
						use:enhance
						class="review-card__delete-form"
						onsubmit={(submitEvent) => {
							if (!confirm('Delete this mission with its earned stamps and progress records?')) {
								submitEvent.preventDefault();
							}
						}}
					>
						<button type="submit" class="admin-button admin-button--danger">Delete mission</button>
					</form>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.admin-page { display: grid; gap: 1rem; }
	.admin-page__back { margin: 0; }
	.admin-page__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.admin-page__section-title { margin-top: 1rem; }
	.admin-suggestions { display: grid; gap: 0.75rem; }
	.admin-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.admin-message--error { background: #fef2f2; border-color: #fecaca; }
	.admin-empty { color: var(--color-muted); }
	.review-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
	.review-card { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; }
	.review-card--suggestion { background: #fffbeb; border-color: #fcd34d; }
	.review-card__kind { margin: 0; font-size: 0.85rem; font-weight: 600; color: #92400e; }
	.review-card__community { margin: 0.25rem 0 0; font-size: 0.9rem; font-weight: 600; color: var(--color-accent-strong); }
	.review-card__title { margin: 0.5rem 0; }
	.review-card__description { margin: 0; color: var(--color-muted); }
	.review-card__details { margin: 1rem 0 0; display: grid; gap: 0.75rem; }
	.review-card__details dt { font-weight: 600; }
	.review-card__details dd { margin: 0.25rem 0 0; }
	.review-card__form { margin-top: 1rem; display: grid; gap: 0.75rem; }
	.review-card__field { display: grid; gap: 0.375rem; }
	.review-card__field span { font-weight: 600; font-size: 0.95rem; }
	.review-card__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.review-card__actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
	.review-card__edit { margin-top: 1rem; border-top: 1px solid var(--color-border); padding-top: 1rem; }
	.review-card__delete-form { margin-top: 0.75rem; }
	.admin-button { padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.admin-button--secondary { background: #6b7280; }
	.admin-button--danger { background: #b91c1c; }
</style>

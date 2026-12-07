<script lang="ts">
	/**
	 * Steward application page for user accounts.
	 */
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	/* -------------------------------------------------------------------------- */
	/* Helpers                                                                    */
	/* -------------------------------------------------------------------------- */

	function statusLabel(status: 'pending' | 'approved' | 'rejected'): string {
		if (status === 'approved') return 'Approved';
		if (status === 'rejected') return 'Rejected';
		return 'Waiting for admin review';
	}
</script>

<svelte:head>
	<title>Warisan | Apply to Be a Steward</title>
</svelte:head>

<section class="steward-page" aria-labelledby="apply-title">
	<p class="steward-page__back"><a href="/">Back to Home</a></p>
	<h1 id="apply-title">Apply to be a steward</h1>
	<p class="steward-page__intro">
		Stewards represent one community: they create missions and festivals, award passport stamps,
		and manage products. Tell the admins about your connection to the community you want to
		represent. Your role stays a regular user until an admin approves your application.
	</p>

	{#if form?.message}
		<p class="apply-message" class:apply-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	<!-- Your applications ----------------------------------------------------- -->
	<section class="apply-panel" aria-labelledby="apply-status-title">
		<h2 id="apply-status-title">Your applications</h2>
		{#if data.applications.length === 0}
			<p class="apply-panel__empty">You have not applied yet. Submit your first application below.</p>
		{:else}
			<ul class="apply-status__list">
				{#each data.applications as application (application.id)}
					<li class="apply-status__item apply-status__item--{application.status}">
						<div class="apply-status__header">
							<p class="apply-status__community">{application.communityName}</p>
							<p class="apply-status__state apply-status__state--{application.status}">
								{statusLabel(application.status)}
							</p>
						</div>
						<p class="apply-status__statement">{application.statement}</p>
						{#if application.reviewComment}
							<p class="apply-status__comment"><strong>Admin comment:</strong> {application.reviewComment}</p>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<!-- New application ------------------------------------------------------- -->
	<section class="apply-panel" aria-labelledby="new-application-title">
		<h2 id="new-application-title">New application</h2>
		<form method="POST" use:enhance class="apply-form">
			<label class="apply-form__field">
				<span>Your name</span>
				<input name="applicantName" type="text" required class="apply-form__input" />
			</label>
			<label class="apply-form__field">
				<span>Community to represent</span>
				<select name="communityId" required class="apply-form__input">
					<option value="" disabled selected>Select a community</option>
					{#each data.communities as community (community.id)}
						<option value={community.id}>{community.name}</option>
					{/each}
				</select>
			</label>
			<label class="apply-form__field">
				<span>Statement of connection</span>
				<textarea
					name="statement"
					required
					class="apply-form__input"
					rows="5"
					minlength="20"
					maxlength="2000"
					placeholder="Who are you, how are you connected to this community, and why should you represent it?"
				></textarea>
			</label>
			<button type="submit" class="apply-form__button">Submit application</button>
		</form>
	</section>
</section>

<style>
	.steward-page { display: grid; gap: 1rem; max-width: 42rem; }
	.steward-page__back { margin: 0; }
	.steward-page__intro { margin: 0; color: var(--color-muted); }
	.apply-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.apply-message--error { background: #fef2f2; border-color: #fecaca; }
	.apply-panel { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; }
	.apply-panel h2 { margin: 0 0 0.75rem; font-size: 1.25rem; }
	.apply-panel__empty { margin: 0; color: var(--color-muted); }
	.apply-status { display: grid; gap: 0.75rem; }
	.apply-status__list { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.75rem; }
	.apply-status__item { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1rem; }
	.apply-status__item--pending { background: #fffbeb; border-color: #fcd34d; }
	.apply-status__item--approved { background: #f0fdf4; border-color: #86efac; }
	.apply-status__item--rejected { background: #fef2f2; border-color: #fca5a5; }
	.apply-status__header { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
	.apply-status__community { margin: 0; font-weight: 600; color: var(--color-accent-strong); }
	.apply-status__state { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-muted); }
	.apply-status__state--approved { color: #166534; }
	.apply-status__state--rejected { color: #b91c1c; }
	.apply-status__state--pending { color: #92400e; }
	.apply-status__statement { margin: 0.5rem 0 0; color: var(--color-muted); }
	.apply-status__comment { margin: 0.75rem 0 0; padding: 0.75rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 0.5rem; color: #7c2d12; }
	.apply-form { display: grid; gap: 1rem; margin-top: 0.5rem; }
	.apply-form__field { display: grid; gap: 0.375rem; }
	.apply-form__field span { font-weight: 600; }
	.apply-form__input { width: 100%; padding: 0.75rem 0.875rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.apply-form__button { justify-self: start; padding: 0.75rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.apply-form__button:hover { background: var(--color-accent); }
</style>

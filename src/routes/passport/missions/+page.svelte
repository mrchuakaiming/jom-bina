<script lang="ts">
	/**
	 * Passport missions page listing approved missions with self-reported progress.
	 */
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	import { createMissionsViewModel } from './missions.viewmodel.svelte.js';

	/* -------------------------------------------------------------------------- */
	/* Props                                                                      */
	/* -------------------------------------------------------------------------- */

	interface Props {
		data: PageData;
		form: ActionData;
	}

	let { data, form }: Props = $props();

	/* -------------------------------------------------------------------------- */
	/* State                                                                      */
	/* -------------------------------------------------------------------------- */

	// The catalogue comes from the server load and does not change while the
	// page is open, so the ViewModel works on the loaded snapshot.
	// svelte-ignore state_referenced_locally
	const missionsView = createMissionsViewModel(data.missions);

	/* -------------------------------------------------------------------------- */
	/* Helpers                                                                    */
	/* -------------------------------------------------------------------------- */

	/**
	 * Returns the display label for a mission progress status.
	 */
	function statusLabel(status: 'completed' | 'in_progress' | 'not_started'): string {
		if (status === 'completed') return 'Completed';
		if (status === 'in_progress') return 'In Progress';
		return 'Not Started';
	}

	/**
	 * Formats an ISO date string for display.
	 */
	function formatEarnedDate(value: string | null): string {
		if (!value) {
			return '';
		}

		const date = new Date(value);
		if (Number.isNaN(date.getTime())) {
			return value;
		}

		return date.toLocaleDateString('en-MY', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}
</script>

<!-- UI --------------------------------------------------------------------- -->
<svelte:head>
	<title>Warisan | Passport Missions</title>
</svelte:head>

<section class="missions-page" aria-labelledby="missions-page-title">
	<p class="missions-page__back"><a href="/passport">Back to Learning Passport</a></p>
	<h1 id="missions-page-title">Missions</h1>
	<p class="missions-page__intro">
		Browse approved missions and mark the ones you are working on. When a steward confirms you
		completed a mission, its stamp shows as Completed in your passport.
	</p>

	{#if form?.message}
		<p class="missions-message" class:missions-message--error={!form.ok} role="status">{form.message}</p>
	{/if}

	{#if !data.hasPersonalPassport}
		<div class="missions-notice" role="status">
			<h2 class="missions-notice__title">No missions for this account</h2>
			<p class="missions-notice__text">
				Personal missions are available for user and steward accounts. NGO and admin accounts do not
				have a personal passport.
			</p>
		</div>
	{:else if data.missions.length === 0}
		<p class="missions-empty">No missions are available yet. Please check back later.</p>
	{:else}
		<form class="missions-filters" aria-label="Mission filters">
			<div class="missions-filters__field">
				<label class="missions-filters__label" for="mission-type-filter">Mission type</label>
				<select
					class="missions-filters__select"
					id="mission-type-filter"
					bind:value={missionsView.missionTypeFilter}
				>
					<option value="">All mission types</option>
					{#each missionsView.missionTypes as missionType (missionType)}
						<option value={missionType}>{missionType}</option>
					{/each}
				</select>
			</div>

			<div class="missions-filters__field">
				<label class="missions-filters__label" for="community-filter">Community</label>
				<select
					class="missions-filters__select"
					id="community-filter"
					bind:value={missionsView.communityFilter}
				>
					<option value="">All communities</option>
					{#each missionsView.communities as community (community)}
						<option value={community}>{community}</option>
					{/each}
				</select>
			</div>

			<button
				class="missions-filters__clear-button"
				type="button"
				disabled={!missionsView.hasActiveFilters}
				onclick={() => missionsView.clearFilters()}
			>
				Clear filters
			</button>
		</form>

		{#if missionsView.filteredMissions.length === 0}
			<p class="missions-empty">No missions match the selected filters. Try clearing the filters.</p>
		{:else}
		<ul class="mission-list">
			{#each missionsView.filteredMissions as mission (mission.id)}
				<li
					class="mission-card mission-card--{mission.progressStatus}"
					class:mission-card--completed={mission.progressStatus === 'completed'}
				>
					<div class="mission-card__header">
						<p class="mission-card__community">{mission.communityName}</p>
						<p class="mission-card__type">{mission.missionType}</p>
						<p class="mission-card__status mission-card__status--{mission.progressStatus}">
							{statusLabel(mission.progressStatus)}
						</p>
					</div>

					<h2 class="mission-card__title">{mission.title}</h2>
					<p class="mission-card__description">{mission.description}</p>

					<dl class="mission-card__details">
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

					{#if mission.progressStatus === 'completed'}
						<p class="mission-card__earned-date">
							Earned on {formatEarnedDate(mission.earnedAt)}
						</p>
					{:else if mission.progressStatus === 'in_progress'}
						<form method="POST" action="?/reset" use:enhance class="mission-card__actions">
							<input type="hidden" name="missionId" value={mission.id} />
							<button type="submit" class="mission-card__button mission-card__button--secondary">
								Mark as not started
							</button>
						</form>
					{:else}
						<form method="POST" action="?/start" use:enhance class="mission-card__actions">
							<input type="hidden" name="missionId" value={mission.id} />
							<button type="submit" class="mission-card__button">Mark as in progress</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
		{/if}
	{/if}
</section>

<style>
	.missions-page { display: grid; gap: 1.5rem; }
	.missions-page__back { margin: 0; }
	.missions-page__intro { margin: 0; color: var(--color-muted); max-width: 42rem; }
	.missions-message { padding: 0.875rem 1rem; border-radius: 0.5rem; background: #ecfdf5; border: 1px solid #a7f3d0; }
	.missions-message--error { background: #fef2f2; border-color: #fecaca; }
	.missions-notice, .mission-card { background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius); padding: 1.25rem; }
	/* Whole-card colour labelling: light grey for not started, amber for in progress,
	   green for completed; text stays dark enough to read on every background. */
	.mission-card--not_started { background: #f5f5f4; border-color: #d6d3d1; }
	.mission-card--in_progress { background: #fff7ed; border-color: #fdba74; }
	.mission-card--completed { background: #f0fdf4; border-color: #86efac; }
	.missions-notice__text { color: var(--color-muted); }
	.missions-empty { color: var(--color-muted); }
	.missions-filters { display: flex; flex-wrap: wrap; gap: 1rem; align-items: flex-end; }
	.missions-filters__field { display: grid; gap: 0.375rem; }
	.missions-filters__label { font-weight: 600; }
	.missions-filters__select { min-width: 12rem; padding: 0.625rem 0.75rem; border: 1px solid #9aa5b1; border-radius: 0.5rem; font: inherit; color: inherit; background: #fff; }
	.missions-filters__clear-button { padding: 0.625rem 1rem; border: 1px solid var(--color-border); border-radius: 0.5rem; background: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.missions-filters__clear-button:disabled { opacity: 0.5; cursor: not-allowed; }
	.mission-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
	.mission-card__header { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
	.mission-card__community { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-accent-strong); }
	.mission-card__type { margin: 0; font-size: 0.9rem; font-weight: 600; color: var(--color-muted); }
	.mission-card__status { margin: 0; font-size: 0.9rem; font-weight: 600; color: #57534e; }
	.mission-card__status--completed { color: #166534; }
	.mission-card__status--in_progress { color: #9a3412; }
	.mission-card--completed .mission-card__status { color: #166534; }
	.mission-card__title { margin: 0.5rem 0; font-size: 1.15rem; }
	.mission-card__description { margin: 0; color: var(--color-muted); }
	.mission-card__details { margin: 1rem 0 0; display: grid; gap: 0.75rem; }
	.mission-card__details dt { font-weight: 600; }
	.mission-card__details dd { margin: 0.25rem 0 0; }
	.mission-card__actions { margin-top: 1rem; }
	.mission-card__button { padding: 0.625rem 1rem; border: 0; border-radius: 0.5rem; background: var(--color-accent-strong); color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
	.mission-card__button:hover { background: var(--color-accent); }
	.mission-card__button--secondary { background: #475569; }
	.mission-card__button--secondary:hover { background: #334155; }
	.mission-card__earned-date { margin: 1rem 0 0; font-weight: 600; color: #166534; }
</style>

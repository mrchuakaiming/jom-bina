<script lang="ts">
	import { goto } from '$app/navigation';
	import { browser } from '$app/env';
	import type { PageData } from './$types';
	import { createFestivalCalendarViewModel } from '#lib/features/festival-calendar/festival-calendar.viewmodel.svelte.js';

	interface Props {
		data: Omit<PageData, 'month' | 'communityId' | 'view'> & {
			month?: string;
			communityId?: string;
			view?: string;
		};
	}

	let { data }: Props = $props();

	// The fallback keeps the current month correct for a direct, unparameterized visit.
	// svelte-ignore state_referenced_locally
	const calendar = createFestivalCalendarViewModel(data.festivals, data.communities, {
		month: data.month,
		communityId: data.communityId,
		view: data.view === 'list' || data.view === 'grid' ? data.view : undefined
	});
	const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

	// Mirror the selected month, community, and view into the URL so a reload
	// or shared link restores the same calendar position. replaceState keeps
	// every month click from flooding the browser history. Browser-only: the
	// server render and component tests have no router to navigate with.
	$effect(() => {
		if (!browser) {
			return;
		}

		const params = new URLSearchParams();
		params.set('month', calendar.month);
		if (calendar.communityId) {
			params.set('community', calendar.communityId);
		}
		if (calendar.view === 'list') {
			params.set('view', 'list');
		}
		void goto(`?${params.toString()}`, { replaceState: true });
	});
</script>

<svelte:head>
	<title>Warisan | Festival Calendar</title>
</svelte:head>

<section class="calendar-page" aria-labelledby="calendar-title">
	<header class="calendar-page__header">
		<div>
			<p class="calendar-page__eyebrow">Community celebrations</p>
			<h1 id="calendar-title">Festival Calendar</h1>
			<p class="calendar-page__suggest">
				<a href="/calendar/suggest">Suggest a festival</a>
			</p>
		</div>
		<label class="calendar-page__filter" for="community-filter">
			<span>Community</span>
			<select id="community-filter" bind:value={calendar.communityId}>
				<option value="">All communities</option>
				{#each calendar.communities as community (community.id)}
					<option value={community.id}>{community.name}</option>
				{/each}
			</select>
		</label>
	</header>

	{#if calendar.hasCommunityFilter}
		<p class="calendar-page__filter-status" role="status">
			Filtered to one community.
			<button type="button" class="calendar-page__clear-filter" onclick={() => calendar.clearCommunityFilter()}>
				Clear community filter
			</button>
		</p>
	{/if}

	<div class="calendar-page__toolbar">
		<div class="calendar-page__month-navigation" aria-label="Month navigation">
			<button type="button" aria-label="Previous month" onclick={() => calendar.previousMonth()}>
				Previous month
			</button>
			<h2 aria-live="polite">{calendar.monthLabel}</h2>
			<button type="button" aria-label="Next month" onclick={() => calendar.nextMonth()}>
				Next month
			</button>
		</div>

		<div class="calendar-page__view-tabs" role="group" aria-label="Calendar view">
			<button
				aria-pressed={calendar.view === 'grid'}
				onclick={() => calendar.setView('grid')}
			>
				Month grid
			</button>
			<button
				aria-pressed={calendar.view === 'list'}
				onclick={() => calendar.setView('list')}
			>
				Chronological list
			</button>
		</div>
	</div>

	{#if calendar.view === 'grid'}
		<div>
			{#if calendar.datedFestivals.length === 0}
				<p class="calendar-page__empty" role="status">
					No dated festivals are listed for this month and community. Choose another community or
					month to explore more.
				</p>
			{/if}
			<table class="calendar-grid" aria-label="Festivals for {calendar.monthLabel}">
				<thead>
					<tr>
						{#each weekdays as weekday (weekday)}
							<th scope="col">{weekday}</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each calendar.monthDays as week (week[0].date)}
						<tr>
							{#each week as day (day.date)}
								<td class:calendar-grid__outside-month={!day.isCurrentMonth}>
									<time class="calendar-grid__date" datetime={day.date}>{day.dayNumber}</time>
									{#if day.festivals.length > 0}
										<ul class="calendar-grid__events">
											{#each day.festivals as festival (festival.id)}
												<li>
													<a href="/calendar/{festival.id}" title={festival.name}>
														{festival.name}
													</a>
												</li>
											{/each}
										</ul>
									{/if}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div>
			{#if calendar.datedFestivals.length === 0}
				<p class="calendar-page__empty" role="status">
					No dated festivals are listed for this month and community. Choose another community or
					month to explore more.
				</p>
			{:else}
				<ol class="calendar-list" aria-label="Festivals in chronological order">
					{#each calendar.datedFestivals as festival (festival.id)}
						<li>
							<time datetime={festival.eventDate}>{festival.eventDate}</time>
							<a href="/calendar/{festival.id}">{festival.name}</a>
							<span>{festival.communityName}</span>
						</li>
					{/each}
				</ol>
			{/if}
		</div>
	{/if}

	<section class="calendar-page__seasonal" aria-labelledby="seasonal-title">
		<div>
			<p class="calendar-page__eyebrow">Outside this month’s dated results</p>
			<h2 id="seasonal-title">Seasonal festivals</h2>
			<p>These entries have no fixed date and are not part of the selected month.</p>
		</div>
		{#if calendar.seasonalFestivals.length === 0}
			<p class="calendar-page__seasonal-empty" role="status">No seasonal festivals are listed.</p>
		{:else}
			<ul class="calendar-page__seasonal-list">
				{#each calendar.seasonalFestivals as festival (festival.id)}
					<li>
						<a href="/calendar/{festival.id}">{festival.name}</a>
						<span>{festival.season}</span>
						<small>{festival.communityName}</small>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</section>

<style>
	.calendar-page {
		--calendar-line: #d7ded8;
		--calendar-event: #e4f1ed;
		--calendar-season: #fbf0df;
	}

	.calendar-page__header,
	.calendar-page__toolbar,
	.calendar-page__month-navigation,
	.calendar-page__view-tabs {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.calendar-page__header {
		align-items: end;
		margin-bottom: 1.5rem;
	}

	.calendar-page__eyebrow {
		margin-bottom: 0.25rem;
		color: var(--color-accent-strong);
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
	}

	.calendar-page h1,
	.calendar-page h2,
	.calendar-page p {
		margin-top: 0;
	}

	.calendar-page h1 {
		margin-bottom: 0;
	}

	.calendar-page__suggest {
		margin-top: 0.5rem;
		margin-bottom: 0;
	}

	.calendar-page__filter {
		display: grid;
		gap: 0.35rem;
		font-weight: 600;
	}

	.calendar-page__filter select,
	.calendar-page__month-navigation button,
	.calendar-page__view-tabs button {
		min-height: 2.75rem;
		border: 1px solid var(--calendar-line);
		border-radius: 0.35rem;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
	}

	.calendar-page__filter select {
		min-width: 13rem;
		padding: 0.5rem 0.75rem;
	}

	.calendar-page__filter-status {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: -0.75rem 0 1.25rem;
		color: var(--color-muted);
	}

	.calendar-page__clear-filter {
		padding: 0.3rem 0.6rem;
		border: 1px solid var(--calendar-line);
		border-radius: 0.35rem;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}

	.calendar-page__toolbar {
		margin-bottom: 1rem;
	}

	.calendar-page__month-navigation {
		justify-content: flex-start;
	}

	.calendar-page__month-navigation h2 {
		min-width: 10rem;
		margin: 0;
		text-align: center;
	}

	.calendar-page__month-navigation button,
	.calendar-page__view-tabs button {
		padding: 0.55rem 0.8rem;
		cursor: pointer;
	}

	.calendar-page__view-tabs {
		justify-content: flex-end;
		gap: 0;
	}

	.calendar-page__view-tabs button {
		border-radius: 0;
	}

	.calendar-page__view-tabs button:first-child {
		border-radius: 0.35rem 0 0 0.35rem;
	}

	.calendar-page__view-tabs button:last-child {
		border-radius: 0 0.35rem 0.35rem 0;
	}

	.calendar-page__view-tabs button[aria-pressed='true'] {
		border-color: var(--color-accent-strong);
		background: var(--color-accent-strong);
		color: white;
	}

	.calendar-grid {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
		background: var(--color-surface);
	}

	.calendar-grid th {
		padding: 0.65rem 0.35rem;
		background: #e8eee9;
		font-size: 0.85rem;
		text-align: left;
	}

	.calendar-grid td {
		width: 14.285%;
		height: 7.25rem;
		padding: 0.45rem;
		border: 1px solid var(--calendar-line);
		vertical-align: top;
	}

	.calendar-grid__outside-month {
		background: #f3f5f2;
		color: #77827a;
	}

	.calendar-grid__date {
		display: block;
		margin-bottom: 0.35rem;
		font-size: 0.85rem;
		font-weight: 700;
	}

	.calendar-grid__events,
	.calendar-page__seasonal-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.calendar-grid__events {
		display: grid;
		gap: 0.25rem;
	}

	.calendar-grid__events a {
		display: block;
		overflow-wrap: anywhere;
		padding: 0.2rem 0.35rem;
		border-radius: 0.2rem;
		background: var(--calendar-event);
		font-size: 0.75rem;
		line-height: 1.25;
		text-decoration: none;
	}

	.calendar-list {
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--calendar-line);
		list-style: none;
	}

	.calendar-list li {
		display: grid;
		grid-template-columns: minmax(7rem, 0.35fr) 1fr minmax(8rem, 0.6fr);
		gap: 1rem;
		padding: 0.9rem 0.5rem;
		border-bottom: 1px solid var(--calendar-line);
	}

	.calendar-page__empty,
	.calendar-page__seasonal-empty {
		padding: 0.9rem 1rem;
		border-left: 3px solid var(--color-accent);
		background: var(--color-surface);
	}

	.calendar-page__seasonal {
		display: grid;
		grid-template-columns: minmax(12rem, 0.6fr) 1.4fr;
		gap: 1.5rem;
		margin-top: 2rem;
		padding: 1.25rem 0;
		border-top: 2px solid #c17a31;
	}

	.calendar-page__seasonal h2 {
		margin-bottom: 0.35rem;
	}

	.calendar-page__seasonal-list {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.75rem;
	}

	.calendar-page__seasonal-list li {
		display: grid;
		gap: 0.2rem;
		padding: 0.8rem;
		border: 1px solid #ead2ae;
		border-radius: 0.35rem;
		background: var(--calendar-season);
	}

	.calendar-page__seasonal-list small {
		color: var(--color-muted);
	}

	@media (max-width: 760px) {
		.calendar-page__header,
		.calendar-page__toolbar {
			align-items: stretch;
			flex-direction: column;
		}

		.calendar-page__toolbar {
			gap: 0.75rem;
		}

		.calendar-page__month-navigation {
			justify-content: space-between;
		}

		.calendar-page__view-tabs {
			justify-content: stretch;
		}

		.calendar-page__view-tabs button {
			flex: 1;
		}

		.calendar-grid th {
			padding: 0.45rem 0.1rem;
			font-size: 0.72rem;
			text-align: center;
		}

		.calendar-grid td {
			height: 5.5rem;
			padding: 0.25rem;
		}

		.calendar-grid__events a {
			font-size: 0.65rem;
		}

		.calendar-list li {
			grid-template-columns: 1fr;
			gap: 0.2rem;
		}

		.calendar-page__seasonal {
			grid-template-columns: 1fr;
			gap: 0.5rem;
		}
	}
</style>
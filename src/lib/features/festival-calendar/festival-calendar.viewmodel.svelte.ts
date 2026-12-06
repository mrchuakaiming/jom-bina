import {
	filterDatedFestivals,
	filterSeasonalFestivals
} from '#lib/domain/festival-filter.js';
import type {
	FestivalCalendarDay,
	FestivalCalendarView,
	FestivalCommunity,
	FestivalSummary
} from './festival-calendar.types';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function formatMonthKey(date: Date): string {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getCurrentMonthKey(date: Date): string {
	// Use Malaysia time so server-side rendering agrees with the calendar's audience.
	const parts = new Intl.DateTimeFormat('en-MY', {
		timeZone: 'Asia/Kuala_Lumpur',
		year: 'numeric',
		month: '2-digit'
	}).formatToParts(date);
	const year = parts.find((part) => part.type === 'year')?.value;
	const month = parts.find((part) => part.type === 'month')?.value;

	return year && month ? `${year}-${month}` : formatMonthKey(date);
}

function formatDateKey(date: Date): string {
	return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function getMonthDays(
	month: string,
	festivals: FestivalSummary[]
): FestivalCalendarDay[][] {
	const [yearText, monthText] = month.split('-');
	const year = Number(yearText);
	const monthIndex = Number(monthText) - 1;
	const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
	const days: FestivalCalendarDay[] = [];

	for (let offset = 0; offset < 42; offset += 1) {
		const date = new Date(Date.UTC(year, monthIndex, offset - firstWeekday + 1));
		const dateKey = formatDateKey(date);

		days.push({
			date: dateKey,
			dayNumber: date.getUTCDate(),
			isCurrentMonth: date.getUTCMonth() === monthIndex,
			festivals: festivals.filter((festival) => festival.eventDate === dateKey)
		});
	}

	return Array.from({ length: 6 }, (_, weekIndex) =>
		days.slice(weekIndex * 7, weekIndex * 7 + 7)
	);
}

/**
 * Creates the reactive state and derived calendar entries for the festival page.
 * Exact-date entries are limited to the selected month; seasonal entries remain
 * separate and are filtered only by community.
 *
 * @param festivals - Festival records returned by the server load.
 * @param communities - Community options returned by the server load.
 * @param initialState - Optional initial state; an omitted month defaults to now.
 */
export function createFestivalCalendarViewModel(
	festivals: FestivalSummary[],
	communities: FestivalCommunity[],
	initialState: {
		month?: string;
		communityId?: string;
		view?: FestivalCalendarView;
		now?: Date;
	} = {}
) {
	const initialMonth = initialState.month && MONTH_PATTERN.test(initialState.month)
		? initialState.month
		: getCurrentMonthKey(initialState.now ?? new Date());
	let selectedMonth = $state(initialMonth);
	let selectedCommunityId = $state(initialState.communityId ?? '');
	let selectedView = $state<FestivalCalendarView>(initialState.view ?? 'grid');

	const matchingFestivals = $derived.by(() => ({
		dated: filterDatedFestivals(festivals, selectedMonth, selectedCommunityId),
		seasonal: filterSeasonalFestivals(festivals, selectedCommunityId)
	}));
	const datedFestivals = $derived(
		sortDatedFestivals(matchingFestivals.dated)
	);
	const seasonalFestivals = $derived(matchingFestivals.seasonal);
	const hasCommunityFilter = $derived(selectedCommunityId.trim().length > 0);
	const monthDays = $derived(getMonthDays(selectedMonth, datedFestivals));
	const monthLabel = $derived(
		new Intl.DateTimeFormat('en-MY', {
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		}).format(new Date(`${selectedMonth}-01T00:00:00Z`))
	);

	return {
		get month() {
			return selectedMonth;
		},
		get monthLabel() {
			return monthLabel;
		},
		get communityId() {
			return selectedCommunityId;
		},
		set communityId(value: string) {
			selectedCommunityId = value;
		},
		get view() {
			return selectedView;
		},
		get communities() {
			return communities;
		},
		get datedFestivals() {
			return datedFestivals;
		},
		get seasonalFestivals() {
			return seasonalFestivals;
		},
		get hasCommunityFilter() {
			return hasCommunityFilter;
		},
		get monthDays() {
			return monthDays;
		},
		previousMonth() {
			selectedMonth = shiftMonth(selectedMonth, -1);
		},
		nextMonth() {
			selectedMonth = shiftMonth(selectedMonth, 1);
		},
		setView(view: FestivalCalendarView) {
			selectedView = view;
		},
		/**
		 * Clears the community filter only. The month is a navigation
		 * control, not a filter, so it is not reset; only the community
		 * filter can narrow results to nothing when no community matches.
		 */
		clearCommunityFilter() {
			selectedCommunityId = '';
		}
	};
}

function shiftMonth(month: string, amount: number): string {
	const [yearText, monthText] = month.split('-');
	return formatMonthKey(new Date(Number(yearText), Number(monthText) - 1 + amount, 1));
}

/**
 * Orders exact-date festivals for the chronological list view: by event
 * date ascending, then by name ascending for festivals on the same date.
 */
function sortDatedFestivals(festivals: FestivalSummary[]): FestivalSummary[] {
	return [...festivals].sort((firstFestival, secondFestival) => {
		const firstDate = firstFestival.eventDate ?? '';
		const secondDate = secondFestival.eventDate ?? '';

		return (
			firstDate.localeCompare(secondDate) ||
			firstFestival.name.localeCompare(secondFestival.name)
		);
	});
}
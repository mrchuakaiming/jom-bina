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

	const datedFestivals = $derived.by(() =>
		festivals
			.filter(
				(festival) =>
					festival.eventDate !== null &&
					festival.eventDate.startsWith(selectedMonth) &&
					(selectedCommunityId === '' || festival.communityId === selectedCommunityId)
			)
			.sort((firstFestival, secondFestival) => {
				const firstDate = firstFestival.eventDate ?? '';
				const secondDate = secondFestival.eventDate ?? '';
				return firstDate.localeCompare(secondDate) || firstFestival.name.localeCompare(secondFestival.name);
			})
	);
	const seasonalFestivals = $derived(
		festivals.filter(
			(festival) =>
				festival.eventDate === null &&
				festival.season !== null &&
				(selectedCommunityId === '' || festival.communityId === selectedCommunityId)
		)
	);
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
		}
	};
}

function shiftMonth(month: string, amount: number): string {
	const [yearText, monthText] = month.split('-');
	return formatMonthKey(new Date(Number(yearText), Number(monthText) - 1 + amount, 1));
}
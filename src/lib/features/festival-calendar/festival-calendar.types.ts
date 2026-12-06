/** Festival fields needed by the calendar listing and its filter controls. */
export type FestivalSummary = {
	id: string;
	name: string;
	communityId: string;
	communityName: string;
	eventDate: string | null;
	season: string | null;
};

/** Community option shown in the calendar filter. */
export type FestivalCommunity = {
	id: string;
	name: string;
};

/** Available calendar presentation modes. */
export type FestivalCalendarView = 'grid' | 'list';

/** A single day in the month grid, including any exact-date festivals. */
export type FestivalCalendarDay = {
	date: string;
	dayNumber: number;
	isCurrentMonth: boolean;
	festivals: FestivalSummary[];
};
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

/** Full festival information shown on the festival detail page. */
export type FestivalDetail = {
	id: string;
	name: string;
	communityName: string;
	/** Display label for the exact date or seasonal description. */
	dateOrSeasonLabel: string | null;
	/** Raw exact date, or null for a seasonal festival. */
	datedEventDate: string | null;
	/** Raw seasonal description, or null for a dated festival. */
	seasonalDescription: string | null;
	description: string;
	howItIsCelebrated: string;
	/** Public image URL, or null when the festival has no image. */
	imageUrl: string | null;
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
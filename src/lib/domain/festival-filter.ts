/**
 * Community and month/year filtering for the festival calendar.
 *
 * A calendar request has two independent criteria: a selected community and
 * a selected month (`YYYY-MM`). For exact-date festivals the two criteria
 * are combined using AND logic: a festival is a match only when its
 * `community_id` matches the selected community (when one is selected) and
 * its `event_date` falls within the selected month.
 *
 * Seasonal festivals never carry an `event_date`, so they can never be a
 * match for the selected month; this module deliberately keeps them out of
 * the dated results and returns them in a separate seasonal list that is
 * filtered only by community, mirroring the "Seasonal festivals" section
 * of the calendar page.
 */
import type { FestivalSummary } from '#lib/features/festival-calendar/festival-calendar.types.js';

/** A month selector value in `YYYY-MM` form. */
export type FestivalMonth = string;

/**
 * Applies the community and month/year filters to exact-date festivals.
 *
 * Both filters are optional; an unset community filter (empty string)
 * matches every community, and the month is required to be a `YYYY-MM`
 * string. When both are set, a festival must satisfy both conditions to
 * be included (AND logic). Seasonal festivals are never returned here:
 * they have no date, so they can never match a month.
 *
 * @param festivals - Festival records from the calendar server load.
 * @param month - The selected month in `YYYY-MM` form.
 * @param communityId - The selected community ID, or an empty string for all.
 * @returns Exact-date festivals in the selected month for the selected
 *   community, preserving the input order.
 */
export function filterDatedFestivals(
	festivals: FestivalSummary[],
	month: FestivalMonth,
	communityId: string
): FestivalSummary[] {
	const matchesCommunity = createCommunityPredicate(communityId);

	return festivals.filter(
		(festival) =>
			festival.eventDate !== null &&
			festival.eventDate.startsWith(month) &&
			matchesCommunity(festival)
	);
}

/**
 * Selects the seasonal festivals that match the community filter.
 *
 * Seasonal festivals are filtered only by community. They are never
 * filtered by the selected month or year because they carry no
 * `event_date`: assigning them a month would invent a date the record
 * does not have. Records that carry neither a date nor a season cannot
 * exist under the `festivals_date_or_season_check` constraint; they are
 * still excluded defensively rather than rendered as seasonal entries.
 *
 * @param festivals - Festival records from the calendar server load.
 * @param communityId - The selected community ID, or an empty string for all.
 * @returns Seasonal festivals for the selected community, preserving the
 *   input order.
 */
export function filterSeasonalFestivals(
	festivals: FestivalSummary[],
	communityId: string
): FestivalSummary[] {
	const matchesCommunity = createCommunityPredicate(communityId);

	return festivals.filter(
		(festival) => festival.eventDate === null && festival.season !== null && matchesCommunity(festival)
	);
}

/**
 * Builds the community predicate shared by the dated and seasonal filters
 * so both lists apply exactly the same community rule.
 */
function createCommunityPredicate(communityId: string): (festival: FestivalSummary) => boolean {
	const selectedCommunityId = communityId.trim();

	if (selectedCommunityId.length === 0) {
		return () => true;
	}

	return (festival) => festival.communityId === selectedCommunityId;
}

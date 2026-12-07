/**
 * Mission type and community filtering for the passport missions listing.
 */
import type { PassportMission } from '#lib/server/passport.js';

/**
 * Filters missions by mission type and community name.
 *
 * Both filters are optional; an unset filter (empty string) matches every
 * mission. When both filters are set, a mission must match both to be
 * included. Comparison is case-insensitive and trims surrounding whitespace
 * so filter selections behave the same regardless of letter case.
 *
 * @param missions - Missions from the passport missions server load.
 * @param missionTypeFilter - Selected mission type, or an empty string for all.
 * @param communityFilter - Selected community name, or an empty string for all.
 * @returns The missions matching the active filters, preserving order.
 */
export function filterMissions(
	missions: PassportMission[],
	missionTypeFilter: string,
	communityFilter: string,
): PassportMission[] {
	const normalizedType = missionTypeFilter.trim().toLowerCase();
	const normalizedCommunity = communityFilter.trim().toLowerCase();

	return missions.filter((mission) => {
		const matchesType =
			normalizedType.length === 0 ||
			mission.missionType.trim().toLowerCase() === normalizedType;
		const matchesCommunity =
			normalizedCommunity.length === 0 ||
			mission.communityName.trim().toLowerCase() === normalizedCommunity;

		return matchesType && matchesCommunity;
	});
}

/**
 * Collects the distinct mission types of the given missions in first-seen order.
 *
 * @param missions - Missions from the passport missions server load.
 * @returns Sorted unique mission type labels for the mission type filter options.
 */
export function collectMissionTypes(missions: PassportMission[]): string[] {
	const missionTypes = new Set<string>();

	for (const mission of missions) {
		if (mission.missionType.trim().length > 0) {
			missionTypes.add(mission.missionType.trim());
		}
	}

	return [...missionTypes].sort((first, second) => first.localeCompare(second));
}

/**
 * Collects the distinct community names of the given missions in first-seen order.
 *
 * @param missions - Missions from the passport missions server load.
 * @returns Sorted unique community names for the community filter options.
 */
export function collectMissionCommunities(missions: PassportMission[]): string[] {
	const communities = new Set<string>();

	for (const mission of missions) {
		if (mission.communityName.trim().length > 0) {
			communities.add(mission.communityName.trim());
		}
	}

	return [...communities].sort((first, second) => first.localeCompare(second));
}

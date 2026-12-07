/**
 * ViewModel for the passport missions page: filters and derived lists.
 */
import {
	collectMissionCommunities,
	collectMissionTypes,
	filterMissions,
} from '#lib/domain/mission-filter.js';
import type { PassportMission } from '#lib/server/passport.js';

/**
 * Manages the mission type and community filters for the missions listing.
 *
 * @param missions - Catalogue snapshot from the missions server load; the
 * catalogue does not change while the page is open.
 */
export function createMissionsViewModel(missions: PassportMission[]) {
	let missionTypeFilter = $state('');
	let communityFilter = $state('');

	const missionTypes = $derived(collectMissionTypes(missions));
	const communities = $derived(collectMissionCommunities(missions));
	const filteredMissions = $derived(
		filterMissions(missions, missionTypeFilter, communityFilter)
	);
	const hasActiveFilters = $derived(
		missionTypeFilter.trim().length > 0 || communityFilter.trim().length > 0
	);

	return {
		get missionTypeFilter() {
			return missionTypeFilter;
		},
		set missionTypeFilter(value: string) {
			missionTypeFilter = value;
		},
		get communityFilter() {
			return communityFilter;
		},
		set communityFilter(value: string) {
			communityFilter = value;
		},
		get missionTypes() {
			return missionTypes;
		},
		get communities() {
			return communities;
		},
		get filteredMissions() {
			return filteredMissions;
		},
		get hasActiveFilters() {
			return hasActiveFilters;
		},
		clearFilters() {
			missionTypeFilter = '';
			communityFilter = '';
		}
	};
}

export type MissionsViewModel = ReturnType<typeof createMissionsViewModel>;

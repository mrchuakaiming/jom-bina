/**
 * Tests for mission filtering on the passport missions page.
 */
import { describe, expect, it } from 'vitest';

import {
	collectMissionCommunities,
	collectMissionTypes,
	filterMissions,
} from '../../src/lib/domain/mission-filter';
import type { PassportMission } from '../../src/lib/server/passport';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createMission(overrides: Partial<PassportMission> = {}): PassportMission {
	return {
		id: 'mission-1',
		title: 'Visit a heritage site',
		missionType: 'Place Visit',
		description: 'Learn about local heritage.',
		completionCriteria: 'Visit with a steward.',
		stampLabel: 'Heritage Explorer',
		communityName: 'Mah Meri',
		progressStatus: 'not_started',
		earnedAt: null,
		...overrides,
	};
}

const MISSIONS: PassportMission[] = [
	createMission({ id: 'mission-1', missionType: 'Place Visit', communityName: 'Mah Meri' }),
	createMission({ id: 'mission-2', missionType: 'Arts and Crafts', communityName: 'Mah Meri' }),
	createMission({ id: 'mission-3', missionType: 'Place Visit', communityName: 'Semai' }),
];

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('filterMissions', () => {
	it('returns every mission when both filters are unset', () => {
		expect(filterMissions(MISSIONS, '', '')).toHaveLength(3);
	});

	it('filters by mission type case-insensitively', () => {
		const result = filterMissions(MISSIONS, 'place visit', '');

		expect(result.map((mission) => mission.id)).toEqual(['mission-1', 'mission-3']);
	});

	it('filters by community', () => {
		const result = filterMissions(MISSIONS, '', 'Mah Meri');

		expect(result.map((mission) => mission.id)).toEqual(['mission-1', 'mission-2']);
	});

	it('combines both filters', () => {
		const result = filterMissions(MISSIONS, 'Place Visit', 'Semai');

		expect(result.map((mission) => mission.id)).toEqual(['mission-3']);
	});

	it('returns no missions when nothing matches', () => {
		expect(filterMissions(MISSIONS, 'Singing', '')).toHaveLength(0);
	});
});

describe('collectMissionTypes', () => {
	it('collects sorted unique mission types', () => {
		expect(collectMissionTypes(MISSIONS)).toEqual(['Arts and Crafts', 'Place Visit']);
	});
});

describe('collectMissionCommunities', () => {
	it('collects sorted unique community names', () => {
		expect(collectMissionCommunities(MISSIONS)).toEqual(['Mah Meri', 'Semai']);
	});
});

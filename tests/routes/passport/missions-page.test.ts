/**
 * Tests for the passport missions page.
 */
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import MissionsPage from '../../../src/routes/passport/missions/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Passport missions page', () => {
	afterEach(() => {
		cleanup();
	});

	it('shows progress states and actions for not started, in progress, and completed missions', () => {
		render(MissionsPage, {
			props: {
				form: null,
				data: {
					hasPersonalPassport: true,
					missions: [
						{
							id: 'mission-1',
							title: 'Visit a community event',
							missionType: 'Place Visit',
							description: 'Join a local cultural event.',
							completionCriteria: 'Attend and check in with a steward.',
							stampLabel: 'Community Explorer',
							communityName: 'Mah Meri',
							progressStatus: 'completed',
							earnedAt: '2026-12-01T10:00:00.000Z',
						},
						{
							id: 'mission-2',
							title: 'Learn a traditional craft',
							missionType: 'Arts and Crafts',
							description: 'Learn about a traditional craft.',
							completionCriteria: 'Complete a craft activity with a steward.',
							stampLabel: 'Craft Learner',
							communityName: 'Semai',
							progressStatus: 'in_progress',
							earnedAt: null,
						},
						{
							id: 'mission-3',
							title: 'Try a traditional dish',
							missionType: 'Traditional Food',
							description: 'Taste a traditional dish.',
							completionCriteria: 'Try the dish with a steward.',
							stampLabel: 'Food Taster',
							communityName: 'Temuan',
							progressStatus: 'not_started',
							earnedAt: null,
						},
					],
				},
			},
		});

		expect(screen.getByRole('heading', { name: 'Missions' })).toBeTruthy();
		expect(screen.getByText('Completed')).toBeTruthy();
		expect(screen.getByText('In Progress')).toBeTruthy();
		expect(screen.getByText('Not Started')).toBeTruthy();
		const listItems = screen.getAllByRole('listitem');
		expect(listItems.some((item) => item.className.includes('mission-card--completed'))).toBe(true);
		expect(listItems.some((item) => item.className.includes('mission-card--in_progress'))).toBe(true);
		expect(listItems.some((item) => item.className.includes('mission-card--not_started'))).toBe(true);
		expect(screen.getByRole('button', { name: 'Mark as not started' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Mark as in progress' })).toBeTruthy();
		expect(screen.queryByRole('button', { name: 'Mark as in progress', exact: false })).toBeTruthy();
		expect(screen.getByText('Earned on 1 December 2026')).toBeTruthy();

		// Filters collect the mission types and communities from the missions.
		const typeFilter = screen.getByLabelText('Mission type') as HTMLSelectElement;
		const typeOptions = [...typeFilter.options].map((option) => option.value).filter(Boolean);
		expect(typeOptions).toEqual(['Arts and Crafts', 'Place Visit', 'Traditional Food']);
		const communityFilter = screen.getByLabelText('Community') as HTMLSelectElement;
		const communityOptions = [...communityFilter.options].map((option) => option.value).filter(Boolean);
		expect(communityOptions).toEqual(['Mah Meri', 'Semai', 'Temuan']);
	});

	it('shows zero actions and an empty state without missions', () => {
		render(MissionsPage, {
			props: {
				form: null,
				data: { hasPersonalPassport: true, missions: [] },
			},
		});

		expect(screen.getByText('No missions are available yet. Please check back later.')).toBeTruthy();
		expect(screen.queryByRole('button')).toBeNull();
	});

	it('shows a clear message for accounts without a personal passport', () => {
		render(MissionsPage, {
			props: {
				form: null,
				data: { hasPersonalPassport: false, missions: [] },
			},
		});

		expect(screen.getByRole('heading', { name: 'No missions for this account' })).toBeTruthy();
	});
});

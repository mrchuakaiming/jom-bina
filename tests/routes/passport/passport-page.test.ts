/**
 * Tests for the learning passport page.
 */
import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';

import PassportPage from '../../../src/routes/passport/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Passport page', () => {
	it('renders approved missions with criteria and stamp state', () => {
		render(PassportPage, {
			props: {
				data: {
					isNgoAccount: false,
					passport: {
						qrToken: 'qr-token-123',
						earnedCount: 1,
						totalCount: 2,
						missions: [
							{
								id: 'mission-1',
								title: 'Visit a community event',
								description: 'Join a local cultural event.',
								completionCriteria: 'Attend and check in with a steward.',
								stampLabel: 'Community Explorer',
								communityName: 'Mah Meri',
								isEarned: true,
								earnedAt: '2026-12-01T10:00:00.000Z',
							},
							{
								id: 'mission-2',
								title: 'Learn a traditional craft',
								description: 'Learn about a traditional craft.',
								completionCriteria: 'Complete a craft activity with a steward.',
								stampLabel: 'Craft Learner',
								communityName: 'Semai',
								isEarned: false,
								earnedAt: null,
							},
						],
					},
				},
			},
		});

		expect(screen.getByRole('heading', { name: 'Learning Passport' })).toBeTruthy();
		expect(screen.getByText('Visit a community event')).toBeTruthy();
		expect(screen.getByText('Attend and check in with a steward.')).toBeTruthy();
		expect(screen.getByText('Community Explorer')).toBeTruthy();
		expect(screen.getByText('Stamp earned')).toBeTruthy();
		expect(screen.getByText('Not earned yet')).toBeTruthy();
		expect(screen.getByText('1')).toBeTruthy();
	});

	it('shows a clear message for NGO accounts', () => {
		render(PassportPage, {
			props: {
				data: {
					isNgoAccount: true,
					passport: null,
				},
			},
		});

		expect(
			screen.getByRole('heading', { name: 'No personal passport for NGO accounts' }),
		).toBeTruthy();
	});
});

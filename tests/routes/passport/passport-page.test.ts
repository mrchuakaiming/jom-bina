/**
 * Tests for the learning passport page.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import PassportPage from '../../../src/routes/passport/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('Passport page', () => {
	afterEach(() => {
		cleanup();
	});

	it('renders approved missions and shows the personal QR code when requested', async () => {
		render(PassportPage, {
			props: {
				data: {
					hasPersonalPassport: true,
					passportQrDataUrl: 'data:image/png;base64,qr-code',
					passport: {
						qrToken: 'qr-token-123',
						earnedCount: 1,
						totalCount: 2,
						missions: [
							{
								id: 'mission-1',
								title: 'Visit a community event',
							missionType: 'place visit',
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
							missionType: 'arts and crafts',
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
		expect(screen.getAllByText('place visit').length).toBeGreaterThan(0);
		expect(screen.getByText('Stamp earned')).toBeTruthy();
		expect(screen.getByText('Not earned yet')).toBeTruthy();
		expect(screen.getByText('qr-token-123')).toBeTruthy();

		const qrButton = screen.getByRole('button', { name: 'Show my QR code' });
		await fireEvent.click(qrButton);

		expect(
			screen.getByRole('img', { name: 'Personal passport QR code for awarding your mission stamp' }),
		).toBeTruthy();
	});

	it('shows a clear message for accounts without a personal passport', () => {
		render(PassportPage, {
			props: {
				data: {
					hasPersonalPassport: false,
					passportQrDataUrl: null,
					passport: null,
				},
			},
		});

		expect(
			screen.getByRole('heading', { name: 'No personal passport for this account' }),
		).toBeTruthy();
	});
	it('shows zero progress and unearned missions for a new user', () => {
		render(PassportPage, {
			props: {
				data: {
					hasPersonalPassport: true,
					passportQrDataUrl: 'data:image/png;base64,qr-code',
					passport: {
						qrToken: 'qr-token-new',
						earnedCount: 0,
						totalCount: 2,
						missions: [
							{
								id: 'mission-1',
								title: 'Visit a community event',
							missionType: 'place visit',
								description: 'Join a local cultural event.',
								completionCriteria: 'Attend and check in with a steward.',
								stampLabel: 'Community Explorer',
								communityName: 'Mah Meri',
								isEarned: false,
								earnedAt: null,
							},
							{
								id: 'mission-2',
								title: 'Learn a traditional craft',
							missionType: 'arts and crafts',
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

		expect(screen.getByText('0')).toBeTruthy();
		expect(screen.getByText('of 2 stamps earned')).toBeTruthy();
		expect(screen.getAllByText('Not earned yet').length).toBe(2);
		expect(screen.queryByText('Stamp earned')).toBeNull();
	});
});

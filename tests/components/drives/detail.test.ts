/**
 * Component tests for the donation drive detail page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import DriveDetailPage from '../../../src/routes/activities/[id]/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createDrive(overrides: Partial<Record<string, unknown>> = {}) {
	return {
		id: 'drive-1',
		title: 'Community Nursery Support Drive (demo)',
		organizer: 'Jom Bina Demo NGO',
		summary: 'A sample activity card.',
		goal: 'Provide approved nursery supplies.',
		impactExplanation: 'Supports the community nursery.',
		joiningInstructions: 'Contact the organiser before attending.',
		eventDate: '2027-06-12',
		location: 'Pos Dipang area, Perak',
		status: 'approved',
		communityId: 'community-a',
		organisationName: 'Jom Bina Demo NGO',
		communityName: 'Semai',
		...overrides
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('/activities/[id] detail page', () => {
	it('renders a physical drive with goal, impact, joining instructions, date, and location', () => {
		render(DriveDetailPage, { data: { drive: createDrive(), hasJoined: false }, form: null });

		expect(screen.getByRole('heading', { name: 'Community Nursery Support Drive (demo)' })).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Goal' })).toBeTruthy();
		expect(screen.getByText('Provide approved nursery supplies.')).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'How your participation helps' })).toBeTruthy();
		expect(screen.getByText('Supports the community nursery.')).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'How to join' })).toBeTruthy();
		expect(screen.getByText('Contact the organiser before attending.')).toBeTruthy();
		expect(screen.getByText('2027-06-12')).toBeTruthy();
		expect(screen.getByText(/Pos Dipang area, Perak/)).toBeTruthy();
		expect(screen.getByText(/Organised by Jom Bina Demo NGO/)).toBeTruthy();
		expect(screen.getByText(/Community: Semai/)).toBeTruthy();
	});

	it('shows the online fallback for a drive with no date and no location', () => {
		render(
			DriveDetailPage,
			{
				data: { drive: createDrive({ eventDate: null, location: null }), hasJoined: false },
				form: null
			}
		);

		expect(screen.getByText(/Online participation/)).toBeTruthy();
		expect(screen.getByText(/Date to be confirmed/)).toBeTruthy();
	});

	it('shows the Join button for a user who has not joined', () => {
		render(DriveDetailPage, { data: { drive: createDrive(), hasJoined: false }, form: null });

		const participation = screen.getByRole('region', { name: 'Participation' });
		expect(participation.querySelector('form[action="?/join"]')).toBeTruthy();
		expect(participation.textContent).toContain('Join');
		expect(participation.textContent).not.toContain('Joined — withdraw');
	});

	it('shows the withdraw button for a user who has joined', () => {
		render(DriveDetailPage, { data: { drive: createDrive(), hasJoined: true }, form: null });

		const participation = screen.getByRole('region', { name: 'Participation' });
		expect(participation.querySelector('form[action="?/withdraw"]')).toBeTruthy();
		expect(participation.textContent).toContain('Joined — withdraw');
	});

	it('shows join success and error feedback messages', () => {
		render(
			DriveDetailPage,
			{ data: { drive: createDrive(), hasJoined: true }, form: { joinSuccess: true } }
		);
		expect(screen.getByText('You have joined this donation drive.')).toBeTruthy();

		cleanup();

		render(
			DriveDetailPage,
			{
				data: { drive: createDrive(), hasJoined: false },
				form: { joinError: 'This donation drive is not open for participation.' }
			}
		);
		expect(
			screen.getByText('This donation drive is not open for participation.')
		).toBeTruthy();
	});

	it('links back to the donation drives listing', () => {
		render(DriveDetailPage, { data: { drive: createDrive(), hasJoined: false }, form: null });

		const backLink = screen.getByRole('link', { name: 'Back to Donation Drives' }) as HTMLAnchorElement;
		expect(backLink.getAttribute('href')).toBe('/activities');
	});
});

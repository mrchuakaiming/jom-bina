/**
 * Component tests for the donation drive listing page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import DonationDrivesPage from '../../../src/routes/activities/+page.svelte';

afterEach(cleanup);

function createData(drives: unknown[]) {
	return { drives, ownSubmissions: [], participationCounts: {}, hasError: false, profile: null };
}

const approvedListedDrive = {
	id: 'drive-1',
	title: 'Community Nursery Support Drive (demo)',
	organizer: 'Jom Bina Demo NGO',
	summary: 'A sample activity card.',
	goal: 'Goal',
	impactExplanation: 'Impact',
	joiningInstructions: 'Instructions',
	eventDate: '2027-06-12',
	location: 'Pos Dipang area, Perak',
	status: 'approved',
	communityId: 'community-a',
	organisationId: 'org-a',
	organisationName: 'Jom Bina Demo NGO',
	communityName: 'Semai'
};

describe('/activities listing page', () => {
	it('renders each published donation drive with its required fields', () => {
		render(DonationDrivesPage, {
			data: createData([
				{
					id: 'drive-1',
					title: 'Community Nursery Support Drive (demo)',
					organizer: 'Jom Bina Demo NGO',
					summary: 'A sample activity card.',
					goal: 'Goal',
					impactExplanation: 'Impact',
					joiningInstructions: 'Instructions',
					eventDate: '2027-06-12',
					location: 'Pos Dipang area, Perak',
					status: 'approved',
					communityId: 'community-a',
					organisationName: 'Jom Bina Demo NGO',
					communityName: 'Semai'
				}
			])
		});

		expect(screen.getByRole('heading', { name: 'Donation Drives' })).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Community Nursery Support Drive (demo)' })).toBeTruthy();
		expect(screen.getByText(/Organised by Jom Bina Demo NGO/)).toBeTruthy();
		expect(screen.getByText(/Community: Semai/)).toBeTruthy();
		expect(screen.getByText('2027-06-12')).toBeTruthy();
		expect(screen.getByText(/Pos Dipang area, Perak/)).toBeTruthy();
		expect(screen.getByText('A sample activity card.')).toBeTruthy();

		const cardLink = screen.getByRole('link', {
			name: 'Community Nursery Support Drive (demo)'
		}) as HTMLAnchorElement;
		expect(cardLink.getAttribute('href')).toBe('/activities/drive-1');
	});

	it('shows the empty state when no donation drives are published', () => {
		render(DonationDrivesPage, { data: createData([]) });

		expect(
			screen.getByText(/There are no published donation drives right now/)
		).toBeTruthy();
	});

	it('shows the NGO create link only for NGO profiles', () => {
		render(DonationDrivesPage, {
			data: { ...createData([]), profile: { role: 'ngo', organisationId: 'org-a' } }
		});

		const createLink = screen.getByRole('link', { name: 'New donation drive' }) as HTMLAnchorElement;
		expect(createLink.getAttribute('href')).toBe('/activities/new');
	});

	it('hides role links for regular profiles', () => {
		render(DonationDrivesPage, {
			data: { ...createData([]), profile: { role: 'user', organisationId: null } }
		});

		expect(screen.queryByRole('link', { name: 'New donation drive' })).toBeNull();
		expect(screen.queryByRole('link', { name: 'Verify pending donation drives' })).toBeNull();
	});

	it('shows the NGO\u2019s own pending and rejected submissions with status badges, separate from the published list', () => {
		render(DonationDrivesPage, {
			data: {
				...createData([approvedListedDrive]),
				ownSubmissions: [
					{
						...approvedListedDrive,
						id: 'drive-2',
						status: 'pending'
					},
					{
						...approvedListedDrive,
						id: 'drive-3',
						status: 'rejected'
					}
				],
				participationCounts: {},
				profile: { role: 'ngo', organisationId: 'org-a' }
			}
		});

		expect(
			screen.getByRole('heading', { name: "Your organisation's submissions" })
		).toBeTruthy();
		expect(screen.getAllByText('Pending verification')).toHaveLength(1);
		expect(screen.getAllByText('Rejected — not public')).toHaveLength(1);
		// The published list shows the approved drive; the management section
		// shows the pending and rejected submissions plus its section heading.
		const driveTitles = screen
			.getAllByRole('heading', { level: 2 })
			.filter((heading) => heading.textContent !== "Your organisation's submissions");
		expect(driveTitles).toHaveLength(3);
	});

	it('shows the admin verify link only for admin profiles', () => {
		render(DonationDrivesPage, {
			data: { ...createData([]), profile: { role: 'admin', organisationId: null } }
		});

		const verifyLink = screen.getByRole('link', {
			name: 'Verify pending donation drives'
		}) as HTMLAnchorElement;
		expect(verifyLink.getAttribute('href')).toBe('/activities/verify');
		expect(screen.queryByRole('link', { name: 'New donation drive' })).toBeNull();
	});
});

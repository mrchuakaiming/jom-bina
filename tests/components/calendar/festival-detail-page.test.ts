/**
 * Tests for the festival detail route page component.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import FestivalDetailPage from '../../../src/routes/calendar/[id]/+page.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const festival = {
	id: '30000000-0000-4000-8000-000000000002',
	name: 'Semai Community Arts Gathering (demo)',
	communityName: 'Semai',
	dateOrSeasonLabel: '22 May 2027',
	datedEventDate: '2027-05-22',
	seasonalDescription: null,
	description: 'A community-led arts gathering.',
	howItIsCelebrated: 'The community decides the shared programme.',
	imageUrl: null as string | null
};

/** Server-loaded layout profile shape used by the page's role check. */
type TestProfile = {
	id: string;
	role: 'user' | 'steward' | 'ngo' | 'admin';
	communityId: string | null;
	organisationId: string | null;
};

const ordinaryUser: TestProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

const steward: TestProfile = {
	id: '20000000-0000-4000-8000-000000000004',
	role: 'steward',
	communityId: '10000000-0000-4000-8000-000000000002',
	organisationId: null
};

function renderDetailPage(profile: TestProfile | null) {
	return render(FestivalDetailPage, {
		props: {
			data: { festival, profile },
			form: null
		}
	});
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* ------------------------------------------------------------------------ */

describe('Festival detail page', () => {
	it('offers the edit-suggestion action to an ordinary user', () => {
		renderDetailPage(ordinaryUser);

		expect(screen.getByRole('button', { name: 'Suggest an edit to this festival' })).toBeTruthy();
	});

	it('opens the edit-suggestion form for an ordinary user', async () => {
		renderDetailPage(ordinaryUser);

		await fireEvent.click(screen.getByRole('button', { name: 'Suggest an edit to this festival' }));

		expect(screen.getByRole('button', { name: 'Submit edit suggestion' })).toBeTruthy();
	});

	it('hides the edit-suggestion action from a steward', () => {
		renderDetailPage(steward);

		// Stewards manage festivals directly, so the ordinary-user suggestion
		// call to action and its hint must not be offered.
		expect(screen.queryByRole('button', { name: 'Suggest an edit to this festival' })).toBeNull();
		expect(
			screen.queryByText('Your suggestion is reviewed by the community\'s steward before anything changes.')
		).toBeNull();
	});

	it('hides the edit-suggestion action from an admin', () => {
		renderDetailPage({ ...ordinaryUser, role: 'admin' });

		expect(screen.queryByRole('button', { name: 'Suggest an edit to this festival' })).toBeNull();
	});

	it('still renders the festival information for a steward without the action', () => {
		renderDetailPage(steward);

		expect(
			screen.getByRole('heading', { level: 1, name: 'Semai Community Arts Gathering (demo)' })
		).toBeTruthy();
		expect(screen.getByText('A community-led arts gathering.')).toBeTruthy();
	});
});

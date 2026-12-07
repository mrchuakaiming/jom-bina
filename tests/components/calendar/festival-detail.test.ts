/**
 * Tests for the festival detail view component.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import FestivalDetail from '../../../src/lib/features/festival-calendar/components/FestivalDetail.svelte';

/* -------------------------------------------------------------------------- */
/* Setup                                                                      */
/* -------------------------------------------------------------------------- */

afterEach(cleanup);

const datedFestival = {
	id: '30000000-0000-4000-8000-000000000002',
	name: 'Semai Community Arts Gathering (demo)',
	communityName: 'Semai',
	dateOrSeasonLabel: '22 May 2027',
	description: 'A community-led arts gathering.',
	howItIsCelebrated: 'The community decides the shared programme.',
	imageUrl: null as string | null
};

const seasonalFestival = {
	id: '30000000-0000-4000-8000-000000000001',
	name: 'Hari Moyang (sample listing)',
	communityName: 'Mah Meri',
	dateOrSeasonLabel: 'Around March–April; confirm the annual date with organisers',
	description: 'A spiritually significant season for the Mah Meri community.',
	howItIsCelebrated: 'The format is determined by the community.',
	imageUrl: null as string | null
};

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('FestivalDetail', () => {
	it('renders the name, community, formatted date, description, and celebration text', () => {
		render(FestivalDetail, { props: { festival: datedFestival } });

		expect(screen.getByRole('heading', { level: 1, name: 'Semai Community Arts Gathering (demo)' })).toBeTruthy();
		expect(screen.getByText('Celebrated by Semai')).toBeTruthy();
		expect(screen.getByText('22 May 2027')).toBeTruthy();
		expect(screen.getByText('A community-led arts gathering.')).toBeTruthy();
		expect(screen.getByText('The community decides the shared programme.')).toBeTruthy();
	});

	it('renders a seasonal festival with its stored description and no exact date', () => {
		render(FestivalDetail, { props: { festival: seasonalFestival } });

		expect(screen.getByRole('heading', { level: 1, name: 'Hari Moyang (sample listing)' })).toBeTruthy();
		expect(
			screen.getByText('Around March–April; confirm the annual date with organisers')
		).toBeTruthy();
		// No date-like label is invented for a seasonal entry.
		expect(screen.queryByText(/\d{1,2} [A-Z][a-z]+ \d{4}/)).toBeNull();
	});

	it('renders text only without an image placeholder when the festival has no image', () => {
		render(FestivalDetail, { props: { festival: datedFestival } });

		expect(screen.queryByRole('img')).toBeNull();
	});

	it('renders the festival image with its name as alternative text', () => {
		render(FestivalDetail, {
			props: {
				festival: {
					...datedFestival,
					imageUrl: 'https://example.supabase.co/storage/v1/object/public/public-images/community/gathering.jpg'
				}
			}
		});

		const image = screen.getByRole('img', { name: 'Semai Community Arts Gathering (demo)' });
		expect((image as HTMLImageElement).getAttribute('src')).toBe(
			'https://example.supabase.co/storage/v1/object/public/public-images/community/gathering.jpg'
		);
	});

	it('replaces a failed image with a placeholder instead of a broken image', async () => {
		render(FestivalDetail, {
			props: {
				festival: {
					...datedFestival,
					imageUrl: 'https://example.supabase.co/storage/v1/object/public/public-images/community/missing.jpg'
				}
			}
		});

		const image = screen.getByRole('img', { name: 'Semai Community Arts Gathering (demo)' });
		await fireEvent.error(image);

		expect(screen.queryByRole('img', { name: 'Semai Community Arts Gathering (demo)' })).toBeNull();
		expect(
			screen.getByRole('img', {
				name: 'No image available for Semai Community Arts Gathering (demo)'
			})
		).toBeTruthy();
		// The festival text remains fully readable after the image failure.
		expect(screen.getByText('A community-led arts gathering.')).toBeTruthy();
	});

	it('keeps rendering text content when the date-or-season label is missing', () => {
		render(FestivalDetail, {
			props: {
				festival: {
					...datedFestival,
					dateOrSeasonLabel: null
				}
			}
		});

		expect(
			screen.getByRole('heading', { level: 1, name: 'Semai Community Arts Gathering (demo)' })
		).toBeTruthy();
		expect(screen.getByText('A community-led arts gathering.')).toBeTruthy();
	});
});

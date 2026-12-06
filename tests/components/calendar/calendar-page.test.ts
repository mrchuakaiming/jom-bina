import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CalendarPage from '../../../src/routes/calendar/+page.svelte';

afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

const communities = [
	{ id: 'community-a', name: 'Mah Meri' },
	{ id: 'community-b', name: 'Semai' }
];

const festivals = [
	{
		id: 'festival-a',
		name: 'Zebra Celebration',
		communityId: 'community-a',
		communityName: 'Mah Meri',
		eventDate: '2026-03-14',
		season: null
	},
	{
		id: 'festival-b',
		name: 'Amber Celebration',
		communityId: 'community-b',
		communityName: 'Semai',
		eventDate: '2026-03-14',
		season: null
	},
	{
		id: 'festival-c',
		name: 'Harvest Season Gathering',
		communityId: 'community-a',
		communityName: 'Mah Meri',
		eventDate: null,
		season: 'After the rice harvest'
	}
];

function renderCalendar(month?: string) {
	return render(CalendarPage, {
		props: {
			data: {
				festivals,
				communities,
				month
			}
		}
	});
}

describe('Festival calendar page', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-10T12:00:00Z'));
	});

	it('defaults to the current month in the month-grid view', () => {
		renderCalendar();

		expect(screen.getByRole('heading', { level: 2, name: 'March 2026' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Month grid' }).getAttribute('aria-pressed')).toBe('true');
		expect(screen.getByRole('table', { name: 'Festivals for March 2026' })).toBeTruthy();
	});

	it('uses the Malaysia month when server time is still in the previous UTC month', () => {
		vi.setSystemTime(new Date('2026-03-31T17:00:00Z'));
		renderCalendar();

		expect(screen.getByRole('heading', { level: 2, name: 'April 2026' })).toBeTruthy();
	});

	it('navigates both directions across a year boundary', async () => {
		renderCalendar('2026-12');

		await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
		expect(screen.getByRole('heading', { level: 2, name: 'January 2027' })).toBeTruthy();

		await fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
		expect(screen.getByRole('heading', { level: 2, name: 'December 2026' })).toBeTruthy();
	});

	it('keeps the selected month and community when switching views', async () => {
		renderCalendar('2026-02');

		await fireEvent.change(screen.getByLabelText('Community'), {
			target: { value: 'community-a' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
		await fireEvent.click(screen.getByRole('button', { name: 'Chronological list' }));

		expect(screen.getByRole('heading', { level: 2, name: 'March 2026' })).toBeTruthy();
		expect((screen.getByLabelText('Community') as HTMLSelectElement).value).toBe('community-a');
		expect(screen.getByRole('button', { name: 'Chronological list' }).getAttribute('aria-pressed')).toBe(
			'true'
		);
		expect(screen.getByRole('link', { name: 'Zebra Celebration' })).toBeTruthy();
		expect(screen.queryByRole('link', { name: 'Amber Celebration' })).toBeNull();
	});

	it('shows every festival on a date and sorts same-date list entries by name', async () => {
		renderCalendar('2026-03');

		const zebraLink = screen.getByRole('link', { name: 'Zebra Celebration' });
		const amberLink = screen.getByRole('link', { name: 'Amber Celebration' });
		expect(zebraLink.closest('td')).toBe(amberLink.closest('td'));
		expect(within(zebraLink.closest('td') as HTMLElement).getByText('14')).toBeTruthy();

		await fireEvent.click(screen.getByRole('button', { name: 'Chronological list' }));
		const list = screen.getByRole('list', { name: 'Festivals in chronological order' });
		const listedNames = within(list)
			.getAllByRole('link')
			.map((link) => link.textContent?.trim());
		expect(listedNames).toEqual(['Amber Celebration', 'Zebra Celebration']);
	});

	it('shows a dated empty state and seasonal festivals outside the day grid', () => {
		renderCalendar('2026-04');

		expect(screen.getByText(/No dated festivals are listed/)).toBeTruthy();
		expect(screen.getByRole('heading', { level: 2, name: 'Seasonal festivals' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'Harvest Season Gathering' })).toBeTruthy();
		expect(screen.getByText('After the rice harvest')).toBeTruthy();
		expect(screen.queryByRole('table', { name: /Harvest Season Gathering/ })).toBeNull();
	});
});
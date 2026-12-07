import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The calendar mirrors its state into the URL with a browser-only effect; the
// component tests have no SvelteKit router, so the effect must stay dormant.
vi.mock('$app/env', () => ({ browser: false }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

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
	},
	{
		id: 'festival-d',
		name: 'River Blessing',
		communityId: 'community-a',
		communityName: 'Mah Meri',
		eventDate: '2026-05-20',
		season: null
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

	it('filters dated festivals by community only while keeping seasonal entries in their own section', async () => {
		renderCalendar('2026-03');

		await fireEvent.change(screen.getByLabelText('Community'), {
			target: { value: 'community-a' }
		});

		expect(screen.getByRole('link', { name: 'Zebra Celebration' })).toBeTruthy();
		expect(screen.queryByRole('link', { name: 'Amber Celebration' })).toBeNull();
		expect(screen.getByRole('heading', { level: 2, name: 'Seasonal festivals' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'Harvest Season Gathering' })).toBeTruthy();
	});

	it('combines the community filter and month navigation with AND logic', async () => {
		renderCalendar('2026-05');

		await fireEvent.change(screen.getByLabelText('Community'), {
			target: { value: 'community-a' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));

		expect(screen.getByRole('heading', { level: 2, name: 'June 2026' })).toBeTruthy();
		expect(screen.getByText(/No dated festivals are listed/)).toBeTruthy();
		expect(screen.queryByRole('link', { name: 'Zebra Celebration' })).toBeNull();
		expect(screen.queryByRole('link', { name: 'Amber Celebration' })).toBeNull();
	});

	it('shows seasonal entries in the separate section rather than as a month match', () => {
		renderCalendar('2026-03');

		const seasonalSection = screen.getByRole('region', { name: 'Seasonal festivals' }) as HTMLElement;
		expect(within(seasonalSection).getByRole('link', { name: 'Harvest Season Gathering' })).toBeTruthy();
		expect(screen.queryByRole('table', { name: /Harvest Season Gathering/ })).toBeNull();
	});

	it('does not match a festival from the same month in a different year', async () => {
		renderCalendar('2027-03');

		expect(screen.getByRole('heading', { level: 2, name: 'March 2027' })).toBeTruthy();
		expect(screen.queryByRole('link', { name: 'Zebra Celebration' })).toBeNull();
		expect(screen.getByText(/No dated festivals are listed/)).toBeTruthy();
		// The seasonal entry stays in its own section, never as a March match.
		expect(screen.getByRole('link', { name: 'Harvest Season Gathering' })).toBeTruthy();
	});

	it('clears the community filter from the empty state and shows every community again', async () => {
		renderCalendar('2026-05');

		await fireEvent.change(screen.getByLabelText('Community'), {
			target: { value: 'community-b' }
		});

		expect(screen.getByText(/No dated festivals are listed/)).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Clear community filter' })).toBeTruthy();

		await fireEvent.click(screen.getByRole('button', { name: 'Clear community filter' }));

		expect((screen.getByLabelText('Community') as HTMLSelectElement).value).toBe('');
		expect(screen.queryByRole('button', { name: 'Clear community filter' })).toBeNull();
		expect(screen.getByRole('link', { name: 'River Blessing' })).toBeTruthy();
	});

	it('keeps the cleared community filter when switching views', async () => {
		renderCalendar('2026-03');

		await fireEvent.change(screen.getByLabelText('Community'), {
			target: { value: 'community-a' }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Clear community filter' }));
		await fireEvent.click(screen.getByRole('button', { name: 'Chronological list' }));

		expect((screen.getByLabelText('Community') as HTMLSelectElement).value).toBe('');
		expect(screen.getByRole('link', { name: 'Amber Celebration' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'Zebra Celebration' })).toBeTruthy();
	});
});
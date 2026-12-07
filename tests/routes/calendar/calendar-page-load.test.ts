/**
 * Tests for the calendar page server load's URL state handling.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/server/repositories/festival-repository', () => ({
	getFestivalCalendarData: vi.fn().mockResolvedValue({
		festivals: [],
		communities: [{ id: 'community-a', name: 'Mah Meri' }]
	})
}));

import { load } from '../../../src/routes/calendar/+page.server';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function createEvent(search: string) {
	return {
		locals: { supabase: {} },
		url: new URL(`http://localhost/calendar${search}`)
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('GET /calendar load', () => {
	it('echoes a well-formed month, community, and view from the URL', async () => {
		const result = await load(
			createEvent('?month=2026-03&community=community-a&view=list') as never
		);

		expect(result.month).toBe('2026-03');
		expect(result.communityId).toBe('community-a');
		expect(result.view).toBe('list');
	});

	it('drops invalid months instead of passing them to the view model', async () => {
		const result = await load(createEvent('?month=2027-13&month2=x') as never);

		expect(result.month).toBeUndefined();
	});

	it('drops unknown view values and missing filters', async () => {
		const result = await load(createEvent('?view=poster') as never);

		expect(result.view).toBeUndefined();
		expect(result.communityId).toBeUndefined();
		expect(result.month).toBeUndefined();
	});

	it('returns the festivals and communities from the repository', async () => {
		const result = await load(createEvent('') as never);

		expect(result.festivals).toEqual([]);
		expect(result.communities).toEqual([{ id: 'community-a', name: 'Mah Meri' }]);
	});
});

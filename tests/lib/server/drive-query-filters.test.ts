/**
 * Tests that the donation drive queries apply the intended status filters.
 *
 * Uses the real module (no module mocks) with a chainable query-builder mock
 * to assert the filters sent to Supabase, because the published listing must
 * be approved-only regardless of what RLS returns for admins and NGOs.
 */
import { describe, expect, it, vi } from 'vitest';

import {
	listDonationDrives,
	listDonationDrivesByStatus
} from '../../../src/lib/server/activities';

/** Chainable query-builder mock that records every eq() filter it receives. */
function createQueryBuilder() {
	const filters: Array<[string, string]> = [];

	const chainable: Record<string, unknown> = new Proxy(
		{},
		{
			get(_target, property) {
				if (property === 'eq') {
					return (column: string, value: string) => {
						filters.push([column, value]);
						return chainable;
					};
				}

				if (property === 'then') {
					return (resolve: (value: unknown) => void) =>
						resolve({ data: [], error: null, count: 0 });
				}

				return () => chainable;
			}
		}
	);

	return { builder: chainable, filters };
}

describe('donation drive query status filters', () => {
	it('filters the published listing to approved drives only', async () => {
		const { builder, filters } = createQueryBuilder();
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await listDonationDrives(supabase as never);

		expect(filters).toContainEqual(['status', 'approved']);
	});

	it('filters management listings by the requested status', async () => {
		const { builder, filters } = createQueryBuilder();
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await listDonationDrivesByStatus(supabase as never, 'pending');

		expect(filters).toContainEqual(['status', 'pending']);
	});

	it('lists every status for management views when no status is given', async () => {
		const { builder, filters } = createQueryBuilder();
		const supabase = { from: vi.fn().mockReturnValue(builder) };

		await listDonationDrivesByStatus(supabase as never);

		expect(filters.filter(([column]) => column === 'status')).toHaveLength(0);
	});
});

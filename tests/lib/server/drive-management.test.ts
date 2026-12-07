/**
 * Tests for participation counts and admin drive deletion.
 */
import { describe, expect, it, vi } from 'vitest';

import {
	deleteDonationDrive,
	getParticipationCounts
} from '../../../src/lib/server/activities';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const DRIVE_A = '50000000-0000-4000-8000-000000000001';
const DRIVE_B = '50000000-0000-4000-8000-000000000002';

function createRpcResult(rows: { activity_id: string; participant_count: number }[] | null, error: unknown = null) {
	return { data: rows, error };
}

function createSupabaseWithRpc(result: { data: unknown; error: unknown }) {
	return { rpc: vi.fn().mockResolvedValue(result) };
}

/* -------------------------------------------------------------------------- */
/* Participation counts                                                       */
/* -------------------------------------------------------------------------- */

describe('getParticipationCounts', () => {
	it('maps the RPC rows to a drive-ID count map', async () => {
		const supabase = createSupabaseWithRpc(
			createRpcResult([
				{ activity_id: DRIVE_A, participant_count: 4 },
				{ activity_id: DRIVE_B, participant_count: 1 }
			])
		);

		const counts = await getParticipationCounts(supabase as never, [DRIVE_A, DRIVE_B]);

		expect(counts.get(DRIVE_A)).toBe(4);
		expect(counts.get(DRIVE_B)).toBe(1);
	});

	it('returns an empty map for drives with no participants', async () => {
		const supabase = createSupabaseWithRpc(createRpcResult([]));

		const counts = await getParticipationCounts(supabase as never, [DRIVE_A]);

		expect(counts.has(DRIVE_A)).toBe(false);
	});

	it('skips the RPC when no drive IDs are requested', async () => {
		const supabase = createSupabaseWithRpc(createRpcResult(null));

		const counts = await getParticipationCounts(supabase as never, []);

		expect(counts.size).toBe(0);
		expect(supabase.rpc).not.toHaveBeenCalled();
	});

	it('returns an empty map when the RPC fails', async () => {
		const supabase = createSupabaseWithRpc(createRpcResult(null, { message: 'denied' }));

		const counts = await getParticipationCounts(supabase as never, [DRIVE_A]);

		expect(counts.size).toBe(0);
	});

	it('requests counts with the aggregate RPC, not raw join rows', async () => {
		const supabase = createSupabaseWithRpc(createRpcResult([]));

		await getParticipationCounts(supabase as never, [DRIVE_A]);

		expect(supabase.rpc).toHaveBeenCalledWith('activity_join_counts', {
			target_activity_ids: [DRIVE_A]
		});
	});
});

/* -------------------------------------------------------------------------- */
/* Admin deletion                                                             */
/* -------------------------------------------------------------------------- */

describe('deleteDonationDrive', () => {
	it('deletes the drive as an admin and reports success', async () => {
		const deleteBuilder = {
			delete: vi.fn().mockReturnThis(),
			eq: vi.fn().mockResolvedValue({ error: null, count: 1 })
		};
		const supabase = { from: vi.fn().mockReturnValue(deleteBuilder) };

		const result = await deleteDonationDrive(
			supabase as never,
			{ role: 'admin' },
			DRIVE_A
		);

		expect(result).toBeNull();
		expect(supabase.from).toHaveBeenCalledWith('activities');
		expect(deleteBuilder.eq).toHaveBeenCalledWith('id', DRIVE_A);
	});

	it('refuses a non-admin profile without contacting the database', async () => {
		const supabase = { from: vi.fn() };

		const result = await deleteDonationDrive(supabase as never, { role: 'user' }, DRIVE_A);
		expect(result).toBe('Only administrators can delete donation drives.');

		const ngoResult = await deleteDonationDrive(supabase as never, { role: 'ngo' }, DRIVE_A);
		expect(ngoResult).toBe('Only administrators can delete donation drives.');

		expect(supabase.from).not.toHaveBeenCalled();
	});

	it('reports an error when the database delete fails', async () => {
		const deleteBuilder = {
			delete: vi.fn().mockReturnThis(),
			eq: vi.fn().mockResolvedValue({ error: { message: 'RLS denied' }, count: 0 })
		};
		const supabase = { from: vi.fn().mockReturnValue(deleteBuilder) };

		const result = await deleteDonationDrive(supabase as never, { role: 'admin' }, DRIVE_A);

		expect(result).toBe('We could not delete the donation drive. Please try again.');
	});

	it('reports a friendly error when the drive no longer exists', async () => {
		const deleteBuilder = {
			delete: vi.fn().mockReturnThis(),
			eq: vi.fn().mockResolvedValue({ error: null, count: 0 })
		};
		const supabase = { from: vi.fn().mockReturnValue(deleteBuilder) };

		const result = await deleteDonationDrive(supabase as never, { role: 'admin' }, DRIVE_A);

		expect(result).toBe('That donation drive no longer exists.');
	});
});

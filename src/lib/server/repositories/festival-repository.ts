import type { SupabaseClient } from '@supabase/supabase-js';

import type {
	FestivalCommunity,
	FestivalSummary
} from '#lib/features/festival-calendar/festival-calendar.types.js';

type FestivalRow = {
	id: string;
	name: string;
	community_id: string;
	event_date: string | null;
	season: string | null;
	communities: { name: string } | { name: string }[] | null;
};

type CommunityRow = {
	id: string;
	name: string;
};

/** Safe error for festival reads; database details stay on the server. */
export class FestivalRepositoryError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'FestivalRepositoryError';
	}
}

function toFestivalSummary(row: FestivalRow): FestivalSummary {
	const community = Array.isArray(row.communities) ? row.communities[0] : row.communities;

	if (!community || typeof community.name !== 'string') {
		throw new FestivalRepositoryError('A festival record has no community name.');
	}

	return {
		id: row.id,
		name: row.name,
		communityId: row.community_id,
		communityName: community.name,
		eventDate: row.event_date,
		season: row.season
	};
}

/**
 * Loads festival calendar entries and the communities available for filtering.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Calendar festivals and community filter options.
 * @throws FestivalRepositoryError when either database query fails.
 */
export async function getFestivalCalendarData(
	supabase: SupabaseClient
): Promise<{ festivals: FestivalSummary[]; communities: FestivalCommunity[] }> {
	const [festivalResult, communityResult] = await Promise.all([
		supabase
			.from('festivals')
			.select('id, name, community_id, event_date, season, communities(name)'),
		supabase.from('communities').select('id, name').order('name', { ascending: true })
	]);

	if (festivalResult.error || !festivalResult.data) {
		throw new FestivalRepositoryError('Unable to load festival calendar entries.');
	}

	if (communityResult.error || !communityResult.data) {
		throw new FestivalRepositoryError('Unable to load festival communities.');
	}

	return {
		festivals: festivalResult.data.map((row) => toFestivalSummary(row as FestivalRow)),
		communities: communityResult.data.map((row) => {
			const community = row as CommunityRow;
			return { id: community.id, name: community.name };
		})
	};
}
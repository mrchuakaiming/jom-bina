import type { SupabaseClient } from '@supabase/supabase-js';

import { PUBLIC_SUPABASE_URL } from '$app/env/public';

import { formatFestivalDateLabel } from '#lib/domain/festival-date.js';
import { buildPublicImageUrl } from '#lib/domain/public-image.js';
import type {
	FestivalCommunity,
	FestivalDetail,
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

type FestivalDetailRow = {
	id: string;
	name: string;
	community_id: string;
	event_date: string | null;
	season: string | null;
	description: string;
	how_it_is_celebrated: string;
	image_path: string | null;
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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Loads one festival for its detail page, including its public image URL.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param festivalId - Festival ID from the route.
 * @returns The festival detail, or null when no festival matches the ID.
 * @throws FestivalRepositoryError when the query fails or a returned row has
 *   an unexpected shape.
 */
export async function getFestivalById(
	supabase: SupabaseClient,
	festivalId: string
): Promise<FestivalDetail | null> {
	if (!UUID_PATTERN.test(festivalId)) {
		return null;
	}

	const { data, error } = await supabase
		.from('festivals')
		.select(
			'id, name, community_id, event_date, season, description, how_it_is_celebrated, image_path, communities(name)'
		)
		.eq('id', festivalId)
		.maybeSingle();

	if (error || !data) {
		if (error) {
			throw new FestivalRepositoryError('Unable to load this festival.');
		}

		return null;
	}

	const row = data as FestivalDetailRow;
	const community = Array.isArray(row.communities) ? row.communities[0] : row.communities;

	if (!community || typeof community.name !== 'string') {
		throw new FestivalRepositoryError('A festival record has no community name.');
	}

	return {
		id: row.id,
		name: row.name,
		communityName: community.name,
		dateOrSeasonLabel: formatFestivalDateLabel({
			eventDate: row.event_date,
			season: row.season
		}),
		description: row.description,
		howItIsCelebrated: row.how_it_is_celebrated,
		imageUrl:
			row.image_path === null || row.image_path.length === 0
				? null
				: buildPublicImageUrl(PUBLIC_SUPABASE_URL, row.image_path)
	};
}
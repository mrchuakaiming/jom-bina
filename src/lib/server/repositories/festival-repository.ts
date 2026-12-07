import type { SupabaseClient } from '@supabase/supabase-js';

import { PUBLIC_SUPABASE_URL } from '$app/env/public';

import { formatFestivalDateLabel } from '#lib/domain/festival-date.js';
import { isFestivalUuid } from '#lib/domain/festival-validation.js';
import { buildPublicImageUrl } from '#lib/domain/public-image.js';
import { isSteward, type PermissionProfile } from '#lib/domain/permissions.js';
import type { FestivalInput } from '#lib/domain/festival-validation.js';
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
		datedEventDate: row.event_date,
		seasonalDescription: row.season,
		description: row.description,
		howItIsCelebrated: row.how_it_is_celebrated,
		imageUrl:
			row.image_path === null || row.image_path.length === 0
				? null
				: buildPublicImageUrl(PUBLIC_SUPABASE_URL, row.image_path)
	};
}

/* -------------------------------------------------------------------------- */
/* Steward festival management                                                */
/* -------------------------------------------------------------------------- */

/** Festival information returned for the steward management pages. */
export type StewardFestival = {
	id: string;
	communityId: string;
	name: string;
	eventDate: string | null;
	season: string | null;
	description: string;
	howItIsCelebrated: string;
	imagePath: string | null;
};

type StewardFestivalRow = {
	id: string;
	community_id: string;
	name: string;
	event_date: string | null;
	season: string | null;
	description: string;
	how_it_is_celebrated: string;
	image_path: string | null;
};

const STEWARD_FESTIVAL_COLUMNS =
	'id, community_id, name, event_date, season, description, how_it_is_celebrated, image_path';

function toStewardFestival(row: StewardFestivalRow): StewardFestival {
	return {
		id: row.id,
		communityId: row.community_id,
		name: row.name,
		eventDate: row.event_date,
		season: row.season,
		description: row.description,
		howItIsCelebrated: row.how_it_is_celebrated,
		imagePath: row.image_path
	};
}

/**
 * Confirms the trusted profile can manage festivals in the specified community.
 *
 * The application-level check mirrors the RLS policy
 * `festivals_steward_insert`/`festivals_steward_update`, which allows a write
 * only when the authenticated profile is the steward of the target community.
 * A browser-supplied community ID is never the source of this scope.
 *
 * @param profile - Trusted profile loaded from the authenticated session.
 * @param communityId - Community ID targeted by a server action.
 * @throws FestivalRepositoryError when the profile is not the linked steward.
 */
export function requireFestivalManagementScope(
	profile: PermissionProfile,
	communityId: string
): void {
	if (!isSteward(profile) || profile.communityId !== communityId) {
		throw new FestivalRepositoryError('You cannot manage festivals for this community.');
	}
}

/**
 * Loads festivals in the authenticated steward's own community for management.
 *
 * The scope is taken from the trusted profile, never from route or form input.
 * Because steward changes publish immediately, there is no approval state to
 * surface: every returned row is the published calendar entry.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @returns Festivals belonging to the steward's community, ordered by name.
 * @throws FestivalRepositoryError when the profile lacks steward scope or the
 *   query fails.
 */
export async function getStewardFestivals(
	supabase: SupabaseClient,
	profile: PermissionProfile
): Promise<StewardFestival[]> {
	if (!isSteward(profile) || profile.communityId === null) {
		throw new FestivalRepositoryError('Only a community steward can manage festivals.');
	}

	const { data, error } = await supabase
		.from('festivals')
		.select(STEWARD_FESTIVAL_COLUMNS)
		.eq('community_id', profile.communityId)
		.order('name', { ascending: true });

	if (error || !data) {
		throw new FestivalRepositoryError('Unable to load this community’s festivals.');
	}

	return data.map((row) => toStewardFestival(row as StewardFestivalRow));
}

/**
 * Loads one festival by ID for the steward edit page.
 *
 * The returned record includes its `community_id` so the caller can verify the
 * steward's scope before exposing any editable page.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param festivalId - Festival ID from the route.
 * @returns The festival, or null when it does not exist.
 * @throws FestivalRepositoryError when the ID is malformed or the query fails.
 */
export async function getFestivalForManagement(
	supabase: SupabaseClient,
	festivalId: string
): Promise<StewardFestival | null> {
	if (!isFestivalUuid(festivalId)) {
		throw new FestivalRepositoryError('This festival request is invalid.');
	}

	const { data, error } = await supabase
		.from('festivals')
		.select(STEWARD_FESTIVAL_COLUMNS)
		.eq('id', festivalId)
		.maybeSingle();

	if (error) {
		throw new FestivalRepositoryError('Unable to load this festival.');
	}

	return data ? toStewardFestival(data as StewardFestivalRow) : null;
}

/**
 * Inserts a new festival for the steward's linked community.
 *
 * Steward changes publish immediately, so no approval status is stored; the
 * RLS policy `festivals_steward_insert` is the database boundary.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param input - Validated festival values including the trusted community ID.
 * @returns The created festival's ID.
 * @throws FestivalRepositoryError when the insert is rejected.
 */
export async function createFestival(
	supabase: SupabaseClient,
	input: FestivalInput & { communityId: string }
): Promise<string> {
	const { data, error } = await supabase
		.from('festivals')
		.insert({
			community_id: input.communityId,
			name: input.name,
			event_date: input.eventDate,
			season: input.season,
			description: input.description,
			how_it_is_celebrated: input.howItIsCelebrated,
			image_path: input.imagePath
		})
		.select('id')
		.single();

	if (error || !data) {
		throw new FestivalRepositoryError('Unable to save this festival. Please try again.');
	}

	const createdId = (data as { id: unknown }).id;

	if (typeof createdId !== 'string') {
		throw new FestivalRepositoryError('The saved festival returned an unexpected result.');
	}

	return createdId;
}

/**
 * Saves a steward's edit to their community's festival.
 *
 * The edit publishes immediately; there is no pending state and no admin
 * approval step. The RLS policy `festivals_steward_update` is the database
 * boundary.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param festivalId - ID of the festival being edited.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @param input - Validated festival values including the trusted community ID.
 * @throws FestivalRepositoryError when the festival is missing, belongs to
 *   another community, or the update is rejected.
 */
export async function updateFestival(
	supabase: SupabaseClient,
	festivalId: string,
	profile: PermissionProfile,
	input: FestivalInput & { communityId: string }
): Promise<void> {
	requireFestivalManagementScope(profile, input.communityId);

	if (!isFestivalUuid(festivalId)) {
		throw new FestivalRepositoryError('This festival request is invalid.');
	}

	const existingFestival = await getFestivalForManagement(supabase, festivalId);

	if (!existingFestival) {
		throw new FestivalRepositoryError('This festival no longer exists.');
	}

	requireFestivalManagementScope(profile, existingFestival.communityId);

	const { error } = await supabase
		.from('festivals')
		.update({
			name: input.name,
			event_date: input.eventDate,
			season: input.season,
			description: input.description,
			how_it_is_celebrated: input.howItIsCelebrated,
			image_path: input.imagePath
		})
		.eq('id', festivalId);

	if (error) {
		throw new FestivalRepositoryError('Unable to save this edit. Please try again.');
	}
}

/**
 * Deletes a festival belonging to the authenticated steward's community.
 *
 * The deletion publishes immediately: the calendar entry disappears with no
 * approval step, matching steward create and edit. Pending edit suggestions
 * targeting the festival are cascade-removed by the database, because such a
 * suggestion can no longer be applied. The RLS policy
 * `festivals_steward_delete` is the database boundary.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param festivalId - ID of the festival being deleted.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @throws FestivalRepositoryError when the festival is missing, belongs to
 *   another community, or the delete is rejected.
 */
export async function deleteFestival(
	supabase: SupabaseClient,
	festivalId: string,
	profile: PermissionProfile
): Promise<void> {
	if (!isFestivalUuid(festivalId)) {
		throw new FestivalRepositoryError('This festival request is invalid.');
	}

	const existingFestival = await getFestivalForManagement(supabase, festivalId);

	if (!existingFestival) {
		throw new FestivalRepositoryError('This festival no longer exists.');
	}

	requireFestivalManagementScope(profile, existingFestival.communityId);

	const { error } = await supabase.from('festivals').delete().eq('id', festivalId);

	if (error) {
		throw new FestivalRepositoryError('Unable to delete this festival. Please try again.');
	}
}
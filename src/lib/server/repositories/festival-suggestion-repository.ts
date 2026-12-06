/**
 * Server-only data access for ordinary-user festival suggestions.
 *
 * Suggestions are pending submissions: they never create or modify rows in
 * the published `festivals` table. Only a community steward's review (task
 * 4.7) applies an approved suggestion. The RLS policies on
 * `festival_suggestions` are the database boundary: submitters can create and
 * read only their own suggestions, and pending suggestions are otherwise
 * visible only to the linked community's steward.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import { isFestivalUuid } from '#lib/domain/festival-validation.js';
import type {
	FestivalEditSuggestionInput,
	NewFestivalSuggestionInput,
	SuggestionTargetFields
} from '#lib/domain/festival-suggestion-validation.js';

/** Safe error for suggestion reads and writes; database details stay on the server. */
export class FestivalSuggestionRepositoryError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'FestivalSuggestionRepositoryError';
	}
}

const TARGET_FESTIVAL_COLUMNS =
	'id, community_id, name, description, how_it_is_celebrated, event_date, season';

type TargetFestivalRow = {
	id: string;
	community_id: string;
	name: string;
	description: string;
	how_it_is_celebrated: string;
	event_date: string | null;
	season: string | null;
};

/**
 * Loads the target festival of an edit suggestion, including its community.
 *
 * The stored values are needed both to detect unchanged proposals and to
 * scope the suggestion to the festival's own community, which the submitter
 * cannot change.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param festivalId - Festival ID from the detail page suggestion action.
 * @returns The festival's community ID and stored fields, or null when it
 *   does not exist.
 * @throws FestivalSuggestionRepositoryError when the ID is malformed or the
 *   query fails.
 */
export async function getFestivalForSuggestion(
	supabase: SupabaseClient,
	festivalId: string
): Promise<{ communityId: string; fields: SuggestionTargetFields } | null> {
	if (!isFestivalUuid(festivalId)) {
		throw new FestivalSuggestionRepositoryError('This festival request is invalid.');
	}

	const { data, error } = await supabase
		.from('festivals')
		.select(TARGET_FESTIVAL_COLUMNS)
		.eq('id', festivalId)
		.maybeSingle();

	if (error) {
		throw new FestivalSuggestionRepositoryError('Unable to load this festival.');
	}

	if (!data) {
		return null;
	}

	const row = data as TargetFestivalRow;

	return {
		communityId: row.community_id,
		fields: {
			name: row.name,
			description: row.description,
			howItIsCelebrated: row.how_it_is_celebrated,
			eventDate: row.event_date,
			season: row.season
		}
	};
}

/**
 * Confirms a proposed community exists before a suggestion is stored.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param communityId - Proposed community ID from the suggestion form.
 * @throws FestivalSuggestionRepositoryError when the community does not exist.
 */
export async function requireSuggestionCommunity(
	supabase: SupabaseClient,
	communityId: string
): Promise<void> {
	const { data, error } = await supabase
		.from('communities')
		.select('id')
		.eq('id', communityId)
		.maybeSingle();

	if (error || !data) {
		throw new FestivalSuggestionRepositoryError('Choose an existing community.');
	}
}

/**
 * Stores a new-festival suggestion with pending status.
 *
 * The submitter ID always comes from the authenticated session; the RLS
 * policy `festival_suggestions_user_insert` rejects any forged ownership.
 * The published `festivals` table is not touched.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param submitterId - Authenticated user ID from the validated session.
 * @param input - Validated proposal values.
 * @throws FestivalSuggestionRepositoryError when the insert is rejected.
 */
export async function createNewFestivalSuggestion(
	supabase: SupabaseClient,
	submitterId: string,
	input: NewFestivalSuggestionInput
): Promise<void> {
	const { error } = await supabase.from('festival_suggestions').insert({
		submitter_id: submitterId,
		community_id: input.communityId,
		suggestion_type: 'new_festival',
		festival_id: null,
		proposed_name: input.name,
		proposed_description: input.description,
		proposed_how_it_is_celebrated: input.howItIsCelebrated,
		proposed_event_date: input.eventDate,
		proposed_season: input.season,
		note: input.note,
		status: 'pending'
	});

	if (error) {
		throw new FestivalSuggestionRepositoryError(
			'We could not submit your suggestion. Please try again.'
		);
	}
}

/**
 * Stores an edit suggestion for an existing festival with pending status.
 *
 * The suggestion is scoped to the target festival's own community; the
 * submitter cannot move a festival to another community or propose an image.
 * Unchanged fields are stored as null so the steward review applies only the
 * proposed changes. The published `festivals` row is not modified.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param submitterId - Authenticated user ID from the validated session.
 * @param communityId - The target festival's community ID.
 * @param input - Validated proposal values.
 * @throws FestivalSuggestionRepositoryError when the insert is rejected.
 */
export async function createFestivalEditSuggestion(
	supabase: SupabaseClient,
	submitterId: string,
	communityId: string,
	input: FestivalEditSuggestionInput
): Promise<void> {
	const { error } = await supabase.from('festival_suggestions').insert({
		submitter_id: submitterId,
		community_id: communityId,
		suggestion_type: 'edit',
		festival_id: input.festivalId,
		proposed_name: input.name,
		proposed_description: input.description,
		proposed_how_it_is_celebrated: input.howItIsCelebrated,
		proposed_event_date: input.eventDate,
		proposed_season: input.season,
		note: input.note,
		status: 'pending'
	});

	if (error) {
		throw new FestivalSuggestionRepositoryError(
			'We could not submit your suggestion. Please try again.'
		);
	}
}

/**
 * Loads the communities available for a new-festival suggestion.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Communities ordered by name.
 * @throws FestivalSuggestionRepositoryError when the query fails.
 */
export async function getSuggestionCommunities(
	supabase: SupabaseClient
): Promise<{ id: string; name: string }[]> {
	const { data, error } = await supabase
		.from('communities')
		.select('id, name')
		.order('name', { ascending: true });

	if (error || !data) {
		throw new FestivalSuggestionRepositoryError('Unable to load communities.');
	}

	return data.map((row) => {
		const community = row as { id: string; name: string };
		return { id: community.id, name: community.name };
	});
}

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
import { formatFestivalDateLabel } from '#lib/domain/festival-date.js';
import { isSteward, type PermissionProfile } from '#lib/domain/permissions.js';
import type { FestivalSuggestionReviewInput } from '#lib/domain/festival-suggestion-review-validation.js';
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

/* -------------------------------------------------------------------------- */
/* Steward suggestion review (task 4.7)                                       */
/* -------------------------------------------------------------------------- */

/** A pending suggestion shown in the steward review queue. */
export type PendingFestivalSuggestion = {
	id: string;
	suggestionType: 'new_festival' | 'edit';
	submitterEmail: string | null;
	communityName: string;
	targetFestivalId: string | null;
	targetFestivalName: string | null;
	/** Proposed name, or null when an edit suggestion keeps the current name. */
	proposedName: string | null;
	/** Proposed description, or null when an edit suggestion keeps the current value. */
	proposedDescription: string | null;
	/** Proposed celebration text, or null when an edit suggestion keeps the current value. */
	proposedHowItIsCelebrated: string | null;
	proposedEventDate: string | null;
	proposedSeason: string | null;
	note: string | null;
	dateOrSeasonLabel: string | null;
};

type PendingSuggestionRow = {
	id: string;
	suggestion_type: 'new_festival' | 'edit';
	submitter_id: string;
	festival_id: string | null;
	proposed_name: string;
	proposed_description: string;
	proposed_how_it_is_celebrated: string;
	proposed_event_date: string | null;
	proposed_season: string | null;
	note: string | null;
	communities: { name: string } | { name: string }[] | null;
	festivals: { name: string } | { name: string }[] | null;
};

const PENDING_SUGGESTION_COLUMNS = `
	id, suggestion_type, submitter_id, festival_id, proposed_name,
	proposed_description, proposed_how_it_is_celebrated,
	proposed_event_date, proposed_season, note,
	communities ( name ),
	festivals ( name )
`;

function toPendingSuggestion(row: PendingSuggestionRow): PendingFestivalSuggestion {
	const community = Array.isArray(row.communities) ? row.communities[0] : row.communities;
	const targetFestival = Array.isArray(row.festivals) ? row.festivals[0] : row.festivals;

	if (!community || typeof community.name !== 'string') {
		throw new FestivalSuggestionRepositoryError(
			'A festival suggestion record has no community name.'
		);
	}

	return {
		id: row.id,
		suggestionType: row.suggestion_type,
		submitterEmail: null,
		communityName: community.name,
		targetFestivalId: row.festival_id,
		targetFestivalName: targetFestival?.name ?? null,
		proposedName: row.proposed_name,
		proposedDescription: row.proposed_description,
		proposedHowItIsCelebrated: row.proposed_how_it_is_celebrated,
		proposedEventDate: row.proposed_event_date,
		proposedSeason: row.proposed_season,
		note: row.note,
		dateOrSeasonLabel: formatFestivalDateLabel({
			eventDate: row.proposed_event_date,
			season: row.proposed_season
		})
	};
}

/**
 * Loads the pending festival suggestions for the steward's own community.
 *
 * The scope is taken from the trusted profile, never from request input, and
 * the RLS policy `festival_suggestions_steward_read` is the database
 * boundary: a steward from another community receives nothing, and an
 * ordinary account cannot read pending suggestions at all.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @returns Pending suggestions for the steward's community, newest first.
 * @throws FestivalSuggestionRepositoryError when the profile lacks steward
 *   scope or the query fails.
 */
export async function getPendingFestivalSuggestions(
	supabase: SupabaseClient,
	profile: PermissionProfile
): Promise<PendingFestivalSuggestion[]> {
	if (!isSteward(profile) || profile.communityId === null) {
		throw new FestivalSuggestionRepositoryError(
			'Only a community steward can review festival suggestions.'
		);
	}

	const { data, error } = await supabase
		.from('festival_suggestions')
		.select(PENDING_SUGGESTION_COLUMNS)
		.eq('community_id', profile.communityId)
		.eq('status', 'pending')
		.order('created_at', { ascending: true });

	if (error || !data) {
		throw new FestivalSuggestionRepositoryError(
			'Unable to load the pending festival suggestions.'
		);
	}

	return data.map((row) => toPendingSuggestion(row as PendingSuggestionRow));
}

/**
 * Applies a steward's approve or reject decision to a pending suggestion.
 *
 * The decision and any resulting festival creation or update run inside the
 * database function `public.review_festival_suggestion`, so review and
 * application are atomic: a failure leaves the suggestion pending and the
 * published calendar unchanged. The function re-checks the caller's steward
 * scope for the suggestion's community, rejects a second review of a
 * completed suggestion, and verifies that an edit suggestion's target
 * festival still belongs to the same community.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile loaded from the authenticated session.
 * @param input - Validated review request.
 * @throws FestivalSuggestionRepositoryError when the caller is not the linked
 *   steward, the suggestion is unknown or already reviewed, or the decision
 *   cannot be applied.
 */
export async function reviewFestivalSuggestion(
	supabase: SupabaseClient,
	profile: PermissionProfile,
	input: FestivalSuggestionReviewInput
): Promise<void> {
	if (!isSteward(profile) || profile.communityId === null) {
		throw new FestivalSuggestionRepositoryError(
			'Only a community steward can review festival suggestions.'
		);
	}

	if (!isFestivalUuid(input.suggestionId)) {
		throw new FestivalSuggestionRepositoryError('This festival suggestion is invalid.');
	}

	const { error: reviewError } = await supabase.rpc('review_festival_suggestion', {
		suggestion_id: input.suggestionId,
		decision: input.decision === 'approve' ? 'approved' : 'rejected'
	});

	if (reviewError) {
		throw new FestivalSuggestionRepositoryError(
			'We could not record this review. Please try again.'
		);
	}
}

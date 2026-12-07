/**
 * Server-side data access for donation drives (`activities`) and participation
 * records (`activity_joins`).
 *
 * All queries run with the request's cookie-aware Supabase client, so Row Level
 * Security decides which rows are visible: approved drives are public, pending
 * or rejected drives are visible only to their NGO or an admin.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { UserRole } from '#lib/domain/permissions.js';

/** Name-only shape of an embedded organisation or community relation. */
type RelationNameRow = { name: string };

/** A donation drive joined with its NGO organisation and community names. */
export type DonationDrive = {
	id: string;
	title: string;
	organizer: string;
	summary: string;
	goal: string;
	impactExplanation: string;
	joiningInstructions: string;
	eventDate: string | null;
	location: string | null;
	status: 'pending' | 'approved' | 'rejected';
	communityId: string;
	organisationId: string | null;
	organisationName: string | null;
	communityName: string | null;
};

/** Database row shape returned by the drive queries. */
type ActivityRow = {
	id: string;
	title: string;
	organizer: string;
	summary: string;
	goal: string;
	impact_explanation: string;
	joining_instructions: string;
	event_date: string | null;
	location: string | null;
	status: 'pending' | 'approved' | 'rejected';
	community_id: string;
	organisation_id: string | null;
	organisations: RelationNameRow | RelationNameRow[] | null;
	communities: RelationNameRow | RelationNameRow[] | null;
};

/** Column list for drive queries, including the NGO and community relations. */
const DRIVE_COLUMNS = `
	id, title, organizer, summary, goal, impact_explanation,
	joining_instructions, event_date, location, status, community_id,
	organisation_id,
	organisations ( name ),
	communities ( name )
`;

/**
 * Reads the name from an embedded relation in either shape it can arrive in.
 *
 * PostgREST returns many-to-one (foreign-key) embeds such as
 * `organisations ( name )` as a single object, while other client configs and
 * test mocks may produce an array. Both shapes must resolve to the same name;
 * reading only the array shape silently turned every drive card into
 * "unlisted organisation / unlisted community".
 */
function getRelationName(value: RelationNameRow | RelationNameRow[] | null): string | null {
	if (!value) {
		return null;
	}

	if (Array.isArray(value)) {
		return value[0]?.name ?? null;
	}

	return value.name;
}

function toDonationDrive(row: ActivityRow): DonationDrive {
	return {
		id: row.id,
		title: row.title,
		organizer: row.organizer,
		summary: row.summary,
		goal: row.goal,
		impactExplanation: row.impact_explanation,
		joiningInstructions: row.joining_instructions,
		eventDate: row.event_date,
		location: row.location,
		status: row.status,
		communityId: row.community_id,
		organisationId: row.organisation_id,
		organisationName: getRelationName(row.organisations) ?? row.organizer,
		communityName: getRelationName(row.communities)
	};
}

/**
 * Lists donation drives for the published `/activities` listing.
 *
 * Only approved drives are returned for every role: the published listing must
 * never blend in pending or rejected submissions, even for admins (who review
 * them in `/activities/verify`) or the owning NGO (which manages its own
 * submissions through its organisation-scoped edit and verify views). The
 * explicit status filter is defence in depth alongside the RLS policies,
 * because RLS alone lets admins and owning NGOs read every status.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Approved drives ordered by event date.
 */
export async function listDonationDrives(supabase: SupabaseClient): Promise<DonationDrive[]> {
	const { data, error } = await supabase
		.from('activities')
		.select(DRIVE_COLUMNS)
		.eq('status', 'approved')
		.order('event_date', { ascending: true, nullsFirst: false })
		.order('id', { ascending: true });

	if (error || !data) {
		return [];
	}

	return data.map((row) => toDonationDrive(row as ActivityRow));
}

/**
 * Lists a pending, approved, or rejected drives for management views.
 *
 * Used by the NGO submission management interface and the admin verification
 * view, which deliberately show non-public statuses. Row Level Security still
 * limits rows to the owning organisation (NGO) or platform (admin).
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param status - The verification status to list, or all statuses when omitted.
 * @returns Drives with the requested status ordered by event date.
 */
export async function listDonationDrivesByStatus(
	supabase: SupabaseClient,
	status?: 'pending' | 'approved' | 'rejected',
): Promise<DonationDrive[]> {
	const query = supabase.from('activities').select(DRIVE_COLUMNS);

	const scopedQuery = status ? query.eq('status', status) : query;

	const { data, error } = await scopedQuery
		.order('event_date', { ascending: true, nullsFirst: false })
		.order('id', { ascending: true });

	if (error || !data) {
		return [];
	}

	return data.map((row) => toDonationDrive(row as ActivityRow));
}

/**
 * Loads one donation drive by ID, respecting the caller's RLS visibility.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param driveId - The donation drive ID from the route parameter.
 * @returns The drive, or null when it is missing, not visible, or the query fails.
 */
export async function getDonationDrive(
	supabase: SupabaseClient,
	driveId: string,
): Promise<DonationDrive | null> {
	const { data, error } = await supabase
		.from('activities')
		.select(DRIVE_COLUMNS)
		.eq('id', driveId)
		.maybeSingle();

	if (error || !data) {
		return null;
	}

	return toDonationDrive(data as ActivityRow);
}

/**
 * Returns whether the signed-in user has joined the specified donation drive.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param driveId - The donation drive ID.
 * @param userId - The authenticated user ID.
 * @returns True when a participation record exists for this user and drive.
 */
export async function hasUserJoined(
	supabase: SupabaseClient,
	driveId: string,
	userId: string,
): Promise<boolean> {
	const { count, error } = await supabase
		.from('activity_joins')
		.select('activity_id', { count: 'exact', head: true })
		.eq('activity_id', driveId)
		.eq('user_id', userId);

	return !error && count !== null && count > 0;
}

/**
 * Records the signed-in user's participation in a donation drive.
 *
 * Duplicate joins are treated as success (idempotent), matching the
 * `(activity_id, user_id)` primary key.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param driveId - The donation drive ID.
 * @param userId - The authenticated user ID.
 * @returns An error message for the user, or null when joined (or already joined).
 */
export async function joinDonationDrive(
	supabase: SupabaseClient,
	driveId: string,
	userId: string,
): Promise<string | null> {
	const { error } = await supabase
		.from('activity_joins')
		.insert({ activity_id: driveId, user_id: userId });

	if (!error) {
		return null;
	}

	// A unique-violation retry is a concurrent repeat of an already-successful
	// join; treat it as success so repeated activations stay idempotent.
	if (error.code === '23505') {
		return null;
	}

	return 'We could not record your participation. Please try again.';
}

/**
 * Removes the signed-in user's own participation in a donation drive.
 *
 * The delete filter includes the user ID, so a caller can never remove another
 * account's participation even if the RLS policy were misconfigured.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param driveId - The donation drive ID.
 * @param userId - The authenticated user ID.
 * @returns An error message for the user, or null when withdrawn.
 */
export async function withdrawFromDonationDrive(
	supabase: SupabaseClient,
	driveId: string,
	userId: string,
): Promise<string | null> {
	const { error } = await supabase
		.from('activity_joins')
		.delete()
		.eq('activity_id', driveId)
		.eq('user_id', userId);

	if (error) {
		return 'We could not remove your participation. Please try again.';
	}

	return null;
}

/**
 * Returns aggregate participation counts for the given donation drives.
 *
 * Counts come from a SECURITY DEFINER database function so an owning NGO can
 * see totals for its own drives and admins can see totals for any drive,
 * while individual participant identities stay private. Drives with no
 * participants are absent from the result and count as zero.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param driveIds - The drive IDs to count participation for.
 * @returns A map of drive ID to participant count; missing IDs mean zero.
 */
export async function getParticipationCounts(
	supabase: SupabaseClient,
	driveIds: string[],
): Promise<Map<string, number>> {
	const counts = new Map<string, number>();

	if (driveIds.length === 0) {
		return counts;
	}

	const { data, error } = await supabase.rpc('activity_join_counts', {
		target_activity_ids: driveIds
	});

	if (error || !data) {
		return counts;
	}

	for (const row of data as { activity_id: string; participant_count: number }[]) {
		counts.set(row.activity_id, Number(row.participant_count));
	}

	return counts;
}

/**
 * Deletes a donation drive and its participation records.
 *
 * Admin-only: RLS (`activities_admin_delete`) rejects non-admin callers, and
 * the explicit role check here gives the action a clean failure path. The
 * database cascade on `activity_joins.activity_id` removes participation
 * records with the drive.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - The trusted profile from the protected-action gate.
 * @param driveId - The donation drive ID to delete.
 * @returns An error message for the user, or null when deleted.
 */
export async function deleteDonationDrive(
	supabase: SupabaseClient,
	profile: { role: UserRole },
	driveId: string,
): Promise<string | null> {
	if (profile.role !== 'admin') {
		return 'Only administrators can delete donation drives.';
	}

	const { error, count } = await supabase
		.from('activities')
		.delete({ count: 'exact' })
		.eq('id', driveId);

	if (error) {
		return 'We could not delete the donation drive. Please try again.';
	}

	if (count === 0) {
		return 'That donation drive no longer exists.';
	}

	return null;
}

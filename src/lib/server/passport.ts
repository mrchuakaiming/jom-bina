/**
 * Server-side data access for the learning passport.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { UserProfile } from './user-profile';

/** Progress state of a mission for the signed-in account. */
export type MissionProgressStatus = 'completed' | 'in_progress' | 'not_started';

/** A published mission shown in the passport missions catalog. */
export type PassportMission = {
	id: string;
	title: string;
	missionType: string;
	description: string;
	completionCriteria: string;
	stampLabel: string;
	communityName: string;
	progressStatus: MissionProgressStatus;
	earnedAt: string | null;
};

/** Passport data for a signed-in user/steward account. */
export type PassportData = {
	qrToken: string;
	missions: PassportMission[];
	earnedCount: number;
	totalCount: number;
};

type MissionRow = {
	id: string;
	title: string;
	mission_type: string;
	description: string;
	completion_criteria: string;
	stamp_label: string;
	communities: { name: string } | { name: string }[] | null;
};

type StampRow = {
	mission_id: string;
	earned_at: string;
};

type ProgressRow = {
	mission_id: string;
};

type ProfileQrRow = {
	qr_token: string;
};

const MISSION_COLUMNS =
	'id, title, mission_type, description, completion_criteria, stamp_label, communities(name)';
const STAMP_COLUMNS = 'mission_id, earned_at';

/**
 * Supported mission types describing the kind of cultural activity. Must match
 * the database check constraint on missions.mission_type.
 */
export const MISSION_TYPES = [
	'place visit',
	'traditional games',
	'dance',
	'singing',
	'arts and crafts',
	'language',
	'traditional food',
	'making friends',
	'other',
] as const;

export type MissionType = (typeof MISSION_TYPES)[number];

/** Title-case labels shown to users for each stored mission type value. */
export const MISSION_TYPE_LABELS: Record<MissionType, string> = {
	'place visit': 'Place Visit',
	'traditional games': 'Traditional Games',
	dance: 'Dance',
	singing: 'Singing',
	'arts and crafts': 'Arts and Crafts',
	language: 'Language',
	'traditional food': 'Traditional Food',
	'making friends': 'Making Friends',
	other: 'Other',
};

function getCommunityName(value: MissionRow['communities']): string {
	if (!value) {
		return 'Unknown community';
	}

	if (Array.isArray(value)) {
		return value[0]?.name ?? 'Unknown community';
	}

	return value.name;
}

/**
 * Loads the signed-in account's passport QR token.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param userId - Authenticated user ID from the validated session.
 * @returns The QR token, or null when the profile cannot be loaded.
 */
export async function getPassportQrToken(
	supabase: SupabaseClient,
	userId: string,
): Promise<string | null> {
	const { data, error } = await supabase
		.from('user_profiles')
		.select('qr_token')
		.eq('id', userId)
		.maybeSingle();

	if (error || !data) {
		return null;
	}

	const row = data as ProfileQrRow;
	return row.qr_token;
}

/**
 * Loads approved missions with the signed-in account's progress state.
 *
 * Earned stamps win over self-reported progress: a stamped mission is always
 * `completed`, a mission marked in progress is `in_progress`, and everything
 * else is `not_started`.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile for the signed-in account.
 * @returns Approved missions with progress states, newest title first.
 * @throws Error when mission or progress data cannot be loaded.
 */
export async function loadPassportMissions(
	supabase: SupabaseClient,
	profile: UserProfile,
): Promise<PassportMission[]> {
	const { data: missionData, error: missionsError } = await supabase
		.from('missions')
		.select(MISSION_COLUMNS)
		.eq('status', 'approved')
		.order('title', { ascending: true });

	if (missionsError || !missionData) {
		throw new Error('Unable to load missions.');
	}

	const { data: stampData, error: stampsError } = await supabase
		.from('mission_stamps')
		.select(STAMP_COLUMNS)
		.eq('user_id', profile.id);

	if (stampsError || !stampData) {
		throw new Error('Unable to load mission stamps.');
	}

	const stampsByMissionId = new Set<string>();
	for (const stamp of stampData as StampRow[]) {
		stampsByMissionId.add(stamp.mission_id);
	}

	const { data: progressData, error: progressError } = await supabase
		.from('mission_progress')
		.select('mission_id')
		.eq('user_id', profile.id);

	if (progressError || !progressData) {
		throw new Error('Unable to load mission progress.');
	}

	const startedMissionIds = new Set(
		(progressData as ProgressRow[]).map((row) => row.mission_id),
	);

	return (missionData as MissionRow[]).map((mission) => {
		const earnedAt = stampsByMissionId.has(mission.id)
			? (stampData as StampRow[]).find((stamp) => stamp.mission_id === mission.id)?.earned_at ??
				null
			: null;
		const progressStatus: MissionProgressStatus = earnedAt
			? 'completed'
			: startedMissionIds.has(mission.id)
				? 'in_progress'
				: 'not_started';

		return {
			id: mission.id,
			title: mission.title,
			missionType: MISSION_TYPE_LABELS[mission.mission_type as MissionType] ?? mission.mission_type,
			description: mission.description,
			completionCriteria: mission.completion_criteria,
			stampLabel: mission.stamp_label,
			communityName: getCommunityName(mission.communities),
			progressStatus,
			earnedAt,
		};
	});
}

/** Result of a self-reported progress action. */
export type MissionProgressResult =
	| { ok: true; message: string }
	| { ok: false; message: string };

/**
 * Marks an approved mission as in progress for the signed-in account.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile for the signed-in account.
 * @param missionId - Approved mission ID to mark.
 * @returns A success or failure result with a user-safe message.
 */
export async function startMission(
	supabase: SupabaseClient,
	profile: UserProfile,
	missionId: string,
): Promise<MissionProgressResult> {
	const { error } = await supabase.from('mission_progress').upsert(
		{ mission_id: missionId, user_id: profile.id },
		{ onConflict: 'mission_id,user_id' },
	);

	if (error) {
		return { ok: false, message: 'We could not update the mission. Please try again.' };
	}

	return { ok: true, message: 'Mission marked as in progress.' };
}

/**
 * Marks a mission as not started by removing the signed-in account's progress record.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile for the signed-in account.
 * @param missionId - Mission ID to reset.
 * @returns A success or failure result with a user-safe message.
 */
export async function resetMissionProgress(
	supabase: SupabaseClient,
	profile: UserProfile,
	missionId: string,
): Promise<MissionProgressResult> {
	const { error } = await supabase
		.from('mission_progress')
		.delete()
		.eq('mission_id', missionId)
		.eq('user_id', profile.id);

	if (error) {
		return { ok: false, message: 'We could not update the mission. Please try again.' };
	}

	return { ok: true, message: 'Mission marked as not started.' };
}

/**
 * Loads the steward's linked community's approved missions for stamp awarding.
 *
 * A steward may only award stamps for their own community's missions, so the
 * list is scoped by the trusted profile's community, never client input.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted steward profile with a linked community.
 * @returns The community's approved missions, newest title first.
 * @throws Error when missions cannot be loaded or the steward has no community.
 */
export async function loadStewardAwardableMissions(
	supabase: SupabaseClient,
	profile: UserProfile,
): Promise<PassportMission[]> {
	if (profile.role !== 'steward' || !profile.communityId) {
		throw new Error('Only a steward linked to a community can award stamps.');
	}

	const { data: missionData, error: missionsError } = await supabase
		.from('missions')
		.select(MISSION_COLUMNS)
		.eq('status', 'approved')
		.eq('community_id', profile.communityId)
		.order('title', { ascending: true });

	if (missionsError || !missionData) {
		throw new Error('Unable to load missions.');
	}

	return (missionData as MissionRow[]).map((mission) => ({
		id: mission.id,
		title: mission.title,
		missionType: MISSION_TYPE_LABELS[mission.mission_type as MissionType] ?? mission.mission_type,
		description: mission.description,
		completionCriteria: mission.completion_criteria,
		stampLabel: mission.stamp_label,
		communityName: getCommunityName(mission.communities),
		progressStatus: 'not_started',
		earnedAt: null,
	}));
}

/**
 * Loads approved missions and the user's earned stamps for the passport page.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile for the signed-in account.
 * @returns Passport data including QR token and progress counts.
 * @throws Error when required passport data cannot be loaded.
 */
export async function loadPassportData(
	supabase: SupabaseClient,
	profile: UserProfile,
): Promise<PassportData> {
	const qrToken = await getPassportQrToken(supabase, profile.id);

	if (!qrToken) {
		throw new Error('Unable to load passport QR token.');
	}

	const missions = await loadPassportMissions(supabase, profile);

	const earnedCount = missions.filter((mission) => mission.progressStatus === 'completed').length;

	return {
		qrToken,
		missions,
		earnedCount,
		totalCount: missions.length,
	};
}

/** Result of an award-stamp action. */
export type AwardStampResult =
	| { ok: true; message: string }
	| { ok: false; message: string };

/**
 * Awards an approved mission stamp to a user identified by passport QR token.
 *
 * The mission must belong to the steward's linked community; a steward can
 * only award their own community's missions, and the check runs server-side
 * against the trusted profile so a crafted request cannot bypass the UI list.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted steward profile with a linked community.
 * @param qrToken - Passport QR token scanned or entered by the steward.
 * @param missionId - Approved mission ID to award.
 * @returns A success or failure result with a user-safe message.
 */
export async function awardStampByQrToken(
	supabase: SupabaseClient,
	profile: UserProfile,
	qrToken: string,
	missionId: string,
): Promise<AwardStampResult> {
	if (profile.role !== 'steward' || !profile.communityId) {
		return { ok: false, message: 'Only a steward linked to a community can award stamps.' };
	}

	const { data: qrData, error: qrError } = await supabase.rpc('resolve_passport_qr', {
		target_qr_token: qrToken,
	});

	if (qrError || !qrData || !Array.isArray(qrData) || qrData.length === 0) {
		return { ok: false, message: 'This QR code is not valid. Please check and try again.' };
	}

	const targetUserId = (qrData[0] as { user_id: string }).user_id;

	const { data: mission, error: missionError } = await supabase
		.from('missions')
		.select('id, status, community_id')
		.eq('id', missionId)
		.maybeSingle();

	if (missionError || !mission) {
		return { ok: false, message: 'The selected mission could not be found.' };
	}

	const missionRow = mission as { id: string; status: string; community_id: string };
	if (missionRow.status !== 'approved') {
		return { ok: false, message: 'This mission is not approved yet, so no stamp can be awarded.' };
	}

	if (missionRow.community_id !== profile.communityId) {
		return {
			ok: false,
			message: 'You can only award stamps for missions belonging to your own community.',
		};
	}

	const { error: insertError } = await supabase.from('mission_stamps').insert({
		mission_id: missionId,
		user_id: targetUserId,
		awarded_by: profile.id,
	});

	if (insertError) {
		// Unique constraint means the stamp was already awarded.
		if (insertError.code === '23505') {
			return { ok: false, message: 'This stamp was already awarded to this user.' };
		}

		return { ok: false, message: 'We could not award the stamp. Please try again.' };
	}

	return { ok: true, message: 'Stamp awarded successfully.' };
}
/** Input for creating a mission as a steward. */
export type CreateMissionInput = {
	title: string;
	missionType: MissionType;
	description: string;
	completionCriteria: string;
	stampLabel: string;
};

/**
 * Creates a pending mission for the steward's linked community.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted steward profile.
 * @param input - Mission fields from the form.
 * @returns A success or failure result.
 */
export async function createMissionForSteward(
	supabase: SupabaseClient,
	profile: UserProfile,
	input: CreateMissionInput,
): Promise<AwardStampResult> {
	if (profile.role !== 'steward' || !profile.communityId) {
		return { ok: false, message: 'Only a steward linked to a community can create missions.' };
	}

	if (!MISSION_TYPES.includes(input.missionType)) {
		return { ok: false, message: 'Please choose a mission type from the list.' };
	}

	const { error: insertError } = await supabase.from('missions').insert({
		title: input.title,
		mission_type: input.missionType,
		description: input.description,
		completion_criteria: input.completionCriteria,
		required_action: input.completionCriteria,
		stamp_label: input.stampLabel,
		community_id: profile.communityId,
		status: 'pending',
		created_by: profile.id,
	});

	if (insertError) {
		return { ok: false, message: 'We could not create the mission. Please try again.' };
	}

	return { ok: true, message: 'Mission submitted for admin review.' };
}

/** A mission waiting for admin review. */
export type PendingMission = {
	id: string;
	title: string;
	missionType: string;
	description: string;
	completionCriteria: string;
	stampLabel: string;
	communityName: string;
	status: string;
};

export type StewardMission = {
	id: string;
	title: string;
	status: 'pending' | 'approved' | 'rejected';
	reviewComment: string | null;
	createdAt: string | null;
};

/**
 * Loads missions for admin review.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Pending missions.
 */
/**
 * Loads missions created for the steward's linked community, including review status.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted steward profile.
 * @returns Missions for the steward's community, newest first.
 */
export async function loadStewardMissions(
	supabase: SupabaseClient,
	profile: UserProfile,
): Promise<StewardMission[]> {
	if (profile.role !== 'steward' || !profile.communityId) {
		return [];
	}

	const { data, error } = await supabase
		.from('missions')
		.select('id, title, status, review_comment, created_at')
		.eq('community_id', profile.communityId)
		.order('created_at', { ascending: false });

	if (error) {
		throw new Error('Unable to load submitted missions.');
	}

	if (!data) {
		return [];
	}

	return (data as Array<{
		id: string;
		title: string;
		status: 'pending' | 'approved' | 'rejected';
		review_comment: string | null;
		created_at: string | null;
	}>).map((row) => ({
		id: row.id,
		title: row.title,
		status: row.status,
		reviewComment: row.review_comment,
		createdAt: row.created_at,
	}));
}
export async function loadPendingMissions(supabase: SupabaseClient): Promise<PendingMission[]> {
	const { data, error } = await supabase
		.from('missions')
		.select(
			'id, title, mission_type, description, completion_criteria, stamp_label, status, communities(name)'
		)
		.eq('status', 'pending')
		.order('title', { ascending: true });

	if (error || !data) {
		return [];
	}

	return (data as Array<{
		id: string;
		title: string;
		mission_type: string;
		description: string;
		completion_criteria: string;
		stamp_label: string;
		status: string;
		communities: { name: string } | { name: string }[] | null;
	}>).map((row) => ({
		id: row.id,
		title: row.title,
		missionType: MISSION_TYPE_LABELS[row.mission_type as MissionType] ?? row.mission_type,
		description: row.description,
		completionCriteria: row.completion_criteria,
		stampLabel: row.stamp_label,
		communityName: getCommunityName(row.communities),
		status: row.status,
	}));
}

/**
 * Reviews a pending mission as admin.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param adminId - Authenticated admin user ID.
 * @param missionId - Mission to review.
 * @param decision - Approved or rejected.
 * @returns Result message.
 */
export async function reviewMission(
	supabase: SupabaseClient,
	profile: UserProfile,
	missionId: string,
	decision: 'approved' | 'rejected',
	reviewComment = '',
): Promise<AwardStampResult> {
	if (profile.role !== 'admin') {
		return { ok: false, message: 'Only admins can review missions.' };
	}

	const trimmedComment = reviewComment.trim();
	if (decision === 'rejected' && !trimmedComment) {
		return { ok: false, message: 'Please add a reason when rejecting a mission.' };
	}

	const { error } = await supabase
		.from('missions')
		.update({
			status: decision,
			reviewed_by: profile.id,
			reviewed_at: new Date().toISOString(),
			review_comment: trimmedComment || null,
		})
		.eq('id', missionId)
		.eq('status', 'pending');

	if (error) {
		return { ok: false, message: 'We could not update the mission. Please try again.' };
	}

	return {
		ok: true,
		message: decision === 'approved' ? 'Mission approved.' : 'Mission rejected.',
	};
}

/**
 * Loads every mission in any verification status for admin management.
 *
 * Unlike the public catalog, this lists pending and rejected missions too so
 * admins can edit or delete them. RLS restricts the rows to admins and the
 * linked community's steward.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Missions ordered by title, or an empty list when none can be read.
 */
export async function loadAdminMissions(
	supabase: SupabaseClient,
): Promise<PendingMission[]> {
	const { data, error } = await supabase
		.from('missions')
		.select(
			'id, title, mission_type, description, completion_criteria, stamp_label, status, communities(name)'
		)
		.order('title', { ascending: true });

	if (error || !data) {
		return [];
	}

	return (data as Array<{
		id: string;
		title: string;
		mission_type: string;
		description: string;
		completion_criteria: string;
		stamp_label: string;
		status: string;
		communities: { name: string } | { name: string }[] | null;
	}>).map((row) => ({
		id: row.id,
		title: row.title,
		missionType: row.mission_type,
		description: row.description,
		completionCriteria: row.completion_criteria,
		stampLabel: row.stamp_label,
		communityName: getCommunityName(row.communities),
		status: row.status,
	}));
}

/** Input for editing a mission as admin. */
export type EditMissionInput = {
	title: string;
	missionType: MissionType;
	description: string;
	completionCriteria: string;
	stampLabel: string;
};

/**
 * Edits any mission as admin.
 *
 * The edit applies immediately and keeps the mission's current verification
 * status, because the admin who edits the content is the authority that
 * published it. Stewards and other roles cannot edit missions directly, so
 * RLS (`missions_admin_update`) rejects their writes as well.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - The trusted profile from the protected-action gate.
 * @param missionId - Mission to edit.
 * @param input - Edited mission content.
 * @returns Result message for the user.
 */
export async function updateMissionAsAdmin(
	supabase: SupabaseClient,
	profile: UserProfile,
	missionId: string,
	input: EditMissionInput,
): Promise<AwardStampResult> {
	if (profile.role !== 'admin') {
		return { ok: false, message: 'Only admins can edit missions.' };
	}

	if (!MISSION_TYPES.includes(input.missionType)) {
		return { ok: false, message: 'Please choose a mission type from the list.' };
	}

	// `required_action` is a legacy NOT NULL column kept in sync with
	// completion_criteria so the database stays consistent.
	const { error, count } = await supabase
		.from('missions')
		.update({
			title: input.title,
			mission_type: input.missionType,
			description: input.description,
			completion_criteria: input.completionCriteria,
			required_action: input.completionCriteria,
			stamp_label: input.stampLabel,
		}, { count: 'exact' })
		.eq('id', missionId);

	if (error) {
		return { ok: false, message: 'We could not update the mission. Please try again.' };
	}

	if (count === 0) {
		return { ok: false, message: 'That mission no longer exists.' };
	}

	return { ok: true, message: 'Mission updated.' };
}

/**
 * Deletes any mission as admin.
 *
 * The database cascade on mission_stamps.mission_id and
 * mission_progress.mission_id removes earned stamps and self-reported
 * progress with the mission. Steward and other non-admin deletes are rejected
 * here and by RLS (`missions_admin_delete`).
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - The trusted profile from the protected-action gate.
 * @param missionId - Mission to delete.
 * @returns Result message for the user.
 */
export async function deleteMissionAsAdmin(
	supabase: SupabaseClient,
	profile: UserProfile,
	missionId: string,
): Promise<AwardStampResult> {
	if (profile.role !== 'admin') {
		return { ok: false, message: 'Only admins can delete missions.' };
	}

	const { error, count } = await supabase
		.from('missions')
		.delete({ count: 'exact' })
		.eq('id', missionId);

	if (error) {
		return { ok: false, message: 'We could not delete the mission. Please try again.' };
	}

	if (count === 0) {
		return { ok: false, message: 'That mission no longer exists.' };
	}

	return { ok: true, message: 'Mission deleted.' };
}

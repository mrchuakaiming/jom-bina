/**
 * Server-side data access and business rules for steward applications.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { UserProfile } from './user-profile';

/** Result of a steward application submit or review action. */
export type StewardApplicationResult =
	| { ok: true; message: string }
	| { ok: false; message: string };

/** The signed-in user's steward application, if any. */
export type MyStewardApplication = {
	id: string;
	status: 'pending' | 'approved' | 'rejected';
	communityName: string;
	statement: string;
	reviewComment: string | null;
	createdAt: string | null;
};

/** A steward application waiting for admin review. */
export type PendingStewardApplication = {
	id: string;
	applicantName: string;
	communityName: string;
	statement: string;
	createdAt: string | null;
};

/** Shortest acceptable statement; shorter text cannot demonstrate a connection. */
const MIN_STATEMENT_LENGTH = 20;
const MAX_STATEMENT_LENGTH = 2000;

type ApplicationRow = {
	id: string;
	status: 'pending' | 'approved' | 'rejected';
	statement: string;
	review_comment: string | null;
	created_at: string | null;
	communities: { name: string } | { name: string }[] | null;
};

type PendingApplicationRow = {
	id: string;
	applicant_name: string;
	statement: string;
	created_at: string | null;
	communities: { name: string } | { name: string }[] | null;
};

function getCommunityName(value: { name: string } | { name: string }[] | null): string {
	if (!value) {
		return 'Unknown community';
	}

	if (Array.isArray(value)) {
		return value[0]?.name ?? 'Unknown community';
	}

	return value.name;
}

/**
 * Loads the signed-in user's steward applications, newest first.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param userId - Authenticated user ID from the validated session.
 * @returns The user's applications; an empty list when none exist.
 */
export async function loadMyStewardApplications(
	supabase: SupabaseClient,
	userId: string,
): Promise<MyStewardApplication[]> {
	const { data, error } = await supabase
		.from('steward_applications')
		.select('id, status, statement, review_comment, created_at, communities(name)')
		.eq('user_id', userId)
		.order('created_at', { ascending: false });

	if (error || !data) {
		throw new Error('Unable to load your steward applications.');
	}

	return (data as ApplicationRow[]).map((row) => ({
		id: row.id,
		status: row.status,
		communityName: getCommunityName(row.communities),
		statement: row.statement,
		reviewComment: row.review_comment,
		createdAt: row.created_at,
	}));
}

/**
 * Submits a steward application for the signed-in user.
 *
 * Only `user` accounts may apply, the statement is validated server-side, and
 * the account's role stays `user` until an admin approves.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted profile for the signed-in account.
 * @param communityId - Selected community for the application.
 * @param statement - Statement of connection to the community.
 * @param applicantName - Display name snapshot for the admin review list.
 * @returns A success or failure result with a user-safe message.
 */
export async function submitStewardApplication(
	supabase: SupabaseClient,
	profile: UserProfile,
	communityId: string,
	statement: string,
	applicantName: string,
): Promise<StewardApplicationResult> {
	if (profile.role !== 'user') {
		return { ok: false, message: 'Only user accounts can apply to be a steward.' };
	}

	const trimmedStatement = statement.trim();
	if (trimmedStatement.length < MIN_STATEMENT_LENGTH) {
		return {
			ok: false,
			message: 'Please write a longer statement so the admin can assess your connection.',
		};
	}

	if (trimmedStatement.length > MAX_STATEMENT_LENGTH) {
		return { ok: false, message: 'Your statement is too long. Please keep it under 2000 characters.' };
	}

	const { error } = await supabase.from('steward_applications').insert({
		user_id: profile.id,
		community_id: communityId,
		statement: trimmedStatement,
		applicant_name: applicantName,
	});

	if (error) {
		return { ok: false, message: 'We could not submit your application. Please try again.' };
	}

	return { ok: true, message: 'Application submitted. An admin will review it soon.' };
}

/**
 * Loads pending steward applications for admin review.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @returns Pending applications, oldest first so early applicants get reviewed first.
 */
export async function loadPendingStewardApplications(
	supabase: SupabaseClient,
): Promise<PendingStewardApplication[]> {
	const { data, error } = await supabase
		.from('steward_applications')
		.select('id, applicant_name, statement, created_at, communities(name)')
		.eq('status', 'pending')
		.order('created_at', { ascending: true });

	if (error || !data) {
		return [];
	}

	return (data as PendingApplicationRow[]).map((row) => ({
		id: row.id,
		applicantName: row.applicant_name,
		communityName: getCommunityName(row.communities),
		statement: row.statement,
		createdAt: row.created_at,
	}));
}

/**
 * Reviews a pending steward application as admin.
 *
 * Approval promotes the applicant to `steward` linked to the applied community;
 * rejection requires a reason and leaves the account as `user`.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param profile - Trusted admin profile.
 * @param applicationId - Pending application to review.
 * @param decision - Approved or rejected.
 * @param reviewComment - Reason, required when rejecting.
 * @returns A success or failure result with a user-safe message.
 */
export async function reviewStewardApplication(
	supabase: SupabaseClient,
	profile: UserProfile,
	applicationId: string,
	decision: 'approved' | 'rejected',
	reviewComment = '',
): Promise<StewardApplicationResult> {
	if (profile.role !== 'admin') {
		return { ok: false, message: 'Only admins can review steward applications.' };
	}

	const trimmedComment = reviewComment.trim();
	if (decision === 'rejected' && trimmedComment.length === 0) {
		return { ok: false, message: 'Please add a reason when rejecting an application.' };
	}

	const { data, error: updateError } = await supabase
		.from('steward_applications')
		.update({
			status: decision,
			reviewed_by: profile.id,
			reviewed_at: new Date().toISOString(),
			review_comment: trimmedComment || null,
		})
		.eq('id', applicationId)
		.eq('status', 'pending')
		.select('user_id, community_id')
		.maybeSingle();

	if (updateError || !data) {
		// No row returned means the application was already reviewed or never existed.
		return { ok: false, message: 'This application is no longer pending.' };
	}

	const row = data as { user_id: string; community_id: string };

	if (decision === 'approved') {
		const { error: promoteError } = await supabase
			.from('user_profiles')
			.update({ role: 'steward', community_id: row.community_id })
			.eq('id', row.user_id)
			.eq('role', 'user');

		if (promoteError) {
			return {
				ok: false,
				message: 'The application was approved but the account could not be promoted. Please try again.',
			};
		}

		return { ok: true, message: 'Application approved. The account is now a steward.' };
	}

	return { ok: true, message: 'Application rejected.' };
}

/**
 * Server-only access to `user_profiles`, including first-login bootstrap.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

import type { UserRole } from '#lib/domain/permissions.js';

/** The trusted role and scope record for a signed-in account. */
export type UserProfile = {
	id: string;
	role: UserRole;
	communityId: string | null;
	organisationId: string | null;
};

/** Database row shape of `public.user_profiles`. */
type UserProfileRow = {
	id: string;
	role: UserRole;
	community_id: string | null;
	organisation_id: string | null;
};

const USER_PROFILE_COLUMNS = 'id, role, community_id, organisation_id';

function toUserProfile(row: UserProfileRow): UserProfile {
	return {
		id: row.id,
		role: row.role,
		communityId: row.community_id,
		organisationId: row.organisation_id
	};
}

/**
 * Loads the signed-in user's profile from the database.
 *
 * Role and scope always come from this trusted record, never from client input.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param userId - Authenticated user ID from the validated session.
 * @returns The user's profile, or null when it is missing or cannot be loaded.
 */
export async function getUserProfile(
	supabase: SupabaseClient,
	userId: string,
): Promise<UserProfile | null> {
	const { data, error } = await supabase
		.from('user_profiles')
		.select(USER_PROFILE_COLUMNS)
		.eq('id', userId)
		.maybeSingle();

	if (error || !data) {
		return null;
	}

	return toUserProfile(data as UserProfileRow);
}

/**
 * Returns the user's profile, creating a default `user` profile on first login.
 *
 * Bootstrap is idempotent: when the profile already exists it is returned
 * unchanged, so repeated logins never duplicate rows or reset role assignments.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param userId - Authenticated user ID from the validated session.
 * @returns The user's profile, or null when it is missing and cannot be created.
 */
export async function ensureUserProfile(
	supabase: SupabaseClient,
	userId: string,
): Promise<UserProfile | null> {
	const existingProfile = await getUserProfile(supabase, userId);

	if (existingProfile) {
		return existingProfile;
	}

	// Insert only the default role; existing roles are never overwritten here.
	const { error } = await supabase
		.from('user_profiles')
		.insert({ id: userId, role: 'user' as UserRole });

	if (error) {
		// Another request may have created the profile concurrently; re-read it.
		return getUserProfile(supabase, userId);
	}

	return getUserProfile(supabase, userId);
}

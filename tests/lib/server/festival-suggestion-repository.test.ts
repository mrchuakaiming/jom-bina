/**
 * Tests for the festival suggestion repository.
 */
import { describe, expect, it, vi } from 'vitest';

import type {
	FestivalEditSuggestionInput,
	NewFestivalSuggestionInput
} from '../../../src/lib/domain/festival-suggestion-validation';
import {
	createFestivalEditSuggestion,
	createNewFestivalSuggestion,
	FestivalSuggestionRepositoryError,
	getFestivalForSuggestion,
	getPendingFestivalSuggestions,
	getSuggestionCommunities,
	requireSuggestionCommunity,
	reviewFestivalSuggestion
} from '../../../src/lib/server/repositories/festival-suggestion-repository';
import type { PermissionProfile } from '../../../src/lib/domain/permissions';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const SUBMITTER_ID = '20000000-0000-4000-8000-000000000001';
const SUGGESTION_ID = '40000000-0000-4000-8000-000000000001';
const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';
const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';

const stewardProfile: PermissionProfile = {
	role: 'steward',
	communityId: COMMUNITY_ID,
	organisationId: null
};

const userProfile: PermissionProfile = {
	role: 'user',
	communityId: null,
	organisationId: null
};

const newSuggestionInput: NewFestivalSuggestionInput = {
	communityId: COMMUNITY_ID,
	name: 'River Blessing',
	description: 'A blessing ceremony at the river.',
	howItIsCelebrated: 'Offerings are prepared by families.',
	eventDate: '2027-06-12',
	season: null,
	note: 'Shared by a community elder.'
};

const editSuggestionInput: FestivalEditSuggestionInput = {
	festivalId: FESTIVAL_ID,
	name: 'River Blessing Ceremony',
	description: null,
	howItIsCelebrated: null,
	eventDate: null,
	season: null,
	note: null
};

const festivalRow = {
	id: FESTIVAL_ID,
	community_id: COMMUNITY_ID,
	name: 'River Blessing',
	description: 'A blessing ceremony at the river.',
	how_it_is_celebrated: 'Offerings are prepared by families.',
	event_date: '2027-06-12',
	season: null
};

/**
 * Builds a Supabase query-builder mock that supports the chained calls used
 * by the repository: from().select().eq().maybeSingle() and
 * from().insert().
 */
function createQueryBuilder(finalResult: { data: unknown; error: unknown }) {
	const builder: Record<string, unknown> = {};
	const chain = () => builder;

	builder.select = vi.fn().mockReturnValue(chain());
	builder.eq = vi.fn().mockReturnValue(chain());
	builder.order = vi.fn().mockResolvedValue(finalResult);
	builder.maybeSingle = vi.fn().mockResolvedValue(finalResult);
	builder.insert = vi.fn().mockResolvedValue(finalResult);

	return builder as never;
}

function createSupabase(builder: never) {
	return { from: vi.fn().mockReturnValue(builder) };
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('getFestivalForSuggestion', () => {
	it('returns the festival community and stored fields', async () => {
		const supabase = createSupabase(createQueryBuilder({ data: festivalRow, error: null }));

		const target = await getFestivalForSuggestion(supabase as never, FESTIVAL_ID);

		expect(target).toEqual({
			communityId: COMMUNITY_ID,
			fields: {
				name: 'River Blessing',
				description: 'A blessing ceremony at the river.',
				howItIsCelebrated: 'Offerings are prepared by families.',
				eventDate: '2027-06-12',
				season: null
			}
		});
	});

	it('returns null for an unknown festival', async () => {
		const supabase = createSupabase(createQueryBuilder({ data: null, error: null }));

		const target = await getFestivalForSuggestion(supabase as never, FESTIVAL_ID);

		expect(target).toBeNull();
	});

	it('rejects a malformed festival ID before querying', async () => {
		const supabase = { from: vi.fn() };

		await expect(
			getFestivalForSuggestion(supabase as never, 'not-a-uuid')
		).rejects.toThrow(FestivalSuggestionRepositoryError);
		expect(supabase.from).not.toHaveBeenCalled();
	});

	it('throws a repository error when the query fails', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: null, error: { message: 'database offline' } })
		);

		await expect(
			getFestivalForSuggestion(supabase as never, FESTIVAL_ID)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});
});

describe('requireSuggestionCommunity', () => {
	it('passes when the proposed community exists', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: { id: COMMUNITY_ID }, error: null })
		);

		await expect(requireSuggestionCommunity(supabase as never, COMMUNITY_ID)).resolves.toBeUndefined();
	});

	it('rejects a community that does not exist', async () => {
		const supabase = createSupabase(createQueryBuilder({ data: null, error: null }));

		await expect(
			requireSuggestionCommunity(supabase as never, COMMUNITY_ID)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});

	it('rejects a community query failure', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: null, error: { message: 'database offline' } })
		);

		await expect(
			requireSuggestionCommunity(supabase as never, COMMUNITY_ID)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});
});

describe('createNewFestivalSuggestion', () => {
	it('stores a pending new-festival suggestion owned by the submitter', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = createSupabase(builder);

		await createNewFestivalSuggestion(supabase as never, SUBMITTER_ID, newSuggestionInput);

		expect(supabase.from).toHaveBeenCalledWith('festival_suggestions');
		expect(builder.insert).toHaveBeenCalledWith({
			submitter_id: SUBMITTER_ID,
			community_id: COMMUNITY_ID,
			suggestion_type: 'new_festival',
			festival_id: null,
			proposed_name: 'River Blessing',
			proposed_description: 'A blessing ceremony at the river.',
			proposed_how_it_is_celebrated: 'Offerings are prepared by families.',
			proposed_event_date: '2027-06-12',
			proposed_season: null,
			note: 'Shared by a community elder.',
			status: 'pending'
		});
	});

	it('throws a repository error when the insert is rejected', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: null, error: { code: '42501' } })
		);

		await expect(
			createNewFestivalSuggestion(supabase as never, SUBMITTER_ID, newSuggestionInput)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});
});

describe('createFestivalEditSuggestion', () => {
	it('stores a pending edit suggestion scoped to the festival community', async () => {
		const builder = createQueryBuilder({ data: null, error: null });
		const supabase = createSupabase(builder);

		await createFestivalEditSuggestion(
			supabase as never,
			SUBMITTER_ID,
			COMMUNITY_ID,
			editSuggestionInput
		);

		expect(supabase.from).toHaveBeenCalledWith('festival_suggestions');
		expect(builder.insert).toHaveBeenCalledWith({
			submitter_id: SUBMITTER_ID,
			community_id: COMMUNITY_ID,
			suggestion_type: 'edit',
			festival_id: FESTIVAL_ID,
			proposed_name: 'River Blessing Ceremony',
			proposed_description: null,
			proposed_how_it_is_celebrated: null,
			proposed_event_date: null,
			proposed_season: null,
			note: null,
			status: 'pending'
		});
	});

	it('throws a repository error when the insert is rejected', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: null, error: { code: '42501' } })
		);

		await expect(
			createFestivalEditSuggestion(supabase as never, SUBMITTER_ID, COMMUNITY_ID, editSuggestionInput)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});
});

describe('getSuggestionCommunities', () => {
	it('returns communities ordered by name', async () => {
		const supabase = createSupabase(
			createQueryBuilder({
				data: [
					{ id: COMMUNITY_ID, name: 'Semai' },
					{ id: '10000000-0000-4000-8000-000000000002', name: 'Mah Meri' }
				],
				error: null
			})
		);

		const communities = await getSuggestionCommunities(supabase as never);

		expect(communities).toEqual([
			{ id: COMMUNITY_ID, name: 'Semai' },
			{ id: '10000000-0000-4000-8000-000000000002', name: 'Mah Meri' }
		]);
	});

	it('throws a repository error when the query fails', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: null, error: { message: 'database offline' } })
		);

		await expect(getSuggestionCommunities(supabase as never)).rejects.toThrow(
			FestivalSuggestionRepositoryError
		);
	});
});

/* -------------------------------------------------------------------------- */
/* Steward review (task 4.7)                                                  */
/* -------------------------------------------------------------------------- */

const pendingSuggestionRow = {
	id: SUGGESTION_ID,
	suggestion_type: 'new_festival' as const,
	submitter_id: SUBMITTER_ID,
	festival_id: null,
	proposed_name: 'River Blessing',
	proposed_description: 'A blessing ceremony at the river.',
	proposed_how_it_is_celebrated: 'Offerings are prepared by families.',
	proposed_event_date: '2027-06-12',
	proposed_season: null,
	note: 'Shared by a community elder.',
	communities: { name: 'Semai' },
	festivals: null
};

const pendingEditSuggestionRow = {
	...pendingSuggestionRow,
	suggestion_type: 'edit' as const,
	festival_id: FESTIVAL_ID,
	proposed_name: 'River Blessing Ceremony',
	proposed_event_date: null,
	proposed_season: 'Around June; confirm the annual date with organisers',
	festivals: { name: 'River Blessing' }
};

describe('getPendingFestivalSuggestions', () => {
	it('loads own-community pending suggestions with review display fields', async () => {
		const builder = createQueryBuilder({ data: [pendingSuggestionRow], error: null });
		const supabase = createSupabase(builder);

		const suggestions = await getPendingFestivalSuggestions(supabase as never, stewardProfile);

		expect(supabase.from).toHaveBeenCalledWith('festival_suggestions');
		expect(builder.eq).toHaveBeenCalledWith('community_id', COMMUNITY_ID);
		expect(builder.eq).toHaveBeenCalledWith('status', 'pending');
		expect(suggestions).toEqual([
			{
				id: SUGGESTION_ID,
				suggestionType: 'new_festival',
				submitterEmail: null,
				communityName: 'Semai',
				targetFestivalId: null,
				targetFestivalName: null,
				proposedName: 'River Blessing',
				proposedDescription: 'A blessing ceremony at the river.',
				proposedHowItIsCelebrated: 'Offerings are prepared by families.',
				proposedEventDate: '2027-06-12',
				proposedSeason: null,
				note: 'Shared by a community elder.',
				dateOrSeasonLabel: '12 June 2027'
			}
		]);
	});

	it('labels an edit suggestion with its target festival and seasonal text', async () => {
		const builder = createQueryBuilder({ data: [pendingEditSuggestionRow], error: null });
		const supabase = createSupabase(builder);

		const suggestions = await getPendingFestivalSuggestions(supabase as never, stewardProfile);

		expect(suggestions[0]?.suggestionType).toBe('edit');
		expect(suggestions[0]?.targetFestivalId).toBe(FESTIVAL_ID);
		expect(suggestions[0]?.targetFestivalName).toBe('River Blessing');
		expect(suggestions[0]?.dateOrSeasonLabel).toBe(
			'Around June; confirm the annual date with organisers'
		);
	});

	it('throws a repository error for a non-steward profile before querying', async () => {
		const supabase = { from: vi.fn() };

		await expect(
			getPendingFestivalSuggestions(supabase as never, userProfile)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
		expect(supabase.from).not.toHaveBeenCalled();
	});

	it('throws a repository error when the query fails', async () => {
		const supabase = createSupabase(
			createQueryBuilder({ data: null, error: { message: 'database offline' } })
		);

		await expect(
			getPendingFestivalSuggestions(supabase as never, stewardProfile)
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});
});

describe('reviewFestivalSuggestion', () => {
	it('records an approve decision through the atomic review function', async () => {
		const rpc = vi.fn().mockResolvedValue({ error: null });
		const supabase = { rpc };

		await reviewFestivalSuggestion(supabase as never, stewardProfile, {
			suggestionId: SUGGESTION_ID,
			decision: 'approve'
		});

		expect(rpc).toHaveBeenCalledWith('review_festival_suggestion', {
			suggestion_id: SUGGESTION_ID,
			decision: 'approved'
		});
	});

	it('records a reject decision through the atomic review function', async () => {
		const rpc = vi.fn().mockResolvedValue({ error: null });
		const supabase = { rpc };

		await reviewFestivalSuggestion(supabase as never, stewardProfile, {
			suggestionId: SUGGESTION_ID,
			decision: 'reject'
		});

		expect(rpc).toHaveBeenCalledWith('review_festival_suggestion', {
			suggestion_id: SUGGESTION_ID,
			decision: 'rejected'
		});
	});

	it('throws a repository error for a non-steward profile before calling the function', async () => {
		const rpc = vi.fn();

		await expect(
			reviewFestivalSuggestion({ rpc } as never, userProfile, {
				suggestionId: SUGGESTION_ID,
				decision: 'approve'
			})
		).rejects.toThrow(FestivalSuggestionRepositoryError);
		expect(rpc).not.toHaveBeenCalled();
	});

	it('throws a repository error when the review function rejects the call', async () => {
		const rpc = vi.fn().mockResolvedValue({ error: { message: 'already reviewed' } });

		await expect(
			reviewFestivalSuggestion({ rpc } as never, stewardProfile, {
				suggestionId: SUGGESTION_ID,
				decision: 'approve'
			})
		).rejects.toThrow(FestivalSuggestionRepositoryError);
	});
});

/**
 * Tests for the edit-suggestion action on the festival detail page.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/public', () => ({
	PUBLIC_SUPABASE_URL: 'https://test.supabase.co',
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-key'
}));

import { actions } from '../../../src/routes/calendar/[id]/+page.server';
import { ensureUserProfile, type UserProfile } from '../../../src/lib/server/user-profile';

/* -------------------------------------------------------------------------- */
/* Mocks                                                                      */
/* -------------------------------------------------------------------------- */

const ensureUserProfileMock = vi.fn<() => Promise<UserProfile | null>>();
vi.mock('../../../src/lib/server/user-profile', () => ({
	ensureUserProfile: (...args: unknown[]) => ensureUserProfileMock(...args)
}));

vi.mock('#lib/server/repositories/festival-repository', () => ({
	getFestivalById: vi.fn(),
	FestivalRepositoryError: class FestivalRepositoryError extends Error {}
}));

vi.mock('#lib/server/repositories/festival-suggestion-repository', () => ({
	createFestivalEditSuggestion: vi.fn(),
	FestivalSuggestionRepositoryError: class FestivalSuggestionRepositoryError extends Error {},
	getFestivalForSuggestion: vi.fn()
}));

import {
	createFestivalEditSuggestion,
	FestivalSuggestionRepositoryError,
	getFestivalForSuggestion
} from '#lib/server/repositories/festival-suggestion-repository';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const FESTIVAL_ID = '30000000-0000-4000-8000-000000000002';
const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

const userProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000001',
	role: 'user',
	communityId: null,
	organisationId: null
};

const stewardProfile: UserProfile = {
	id: '20000000-0000-4000-8000-000000000004',
	role: 'steward',
	communityId: COMMUNITY_ID,
	organisationId: null
};

const target = {
	communityId: COMMUNITY_ID,
	fields: {
		name: 'River Blessing',
		description: 'A blessing ceremony at the river.',
		howItIsCelebrated: 'Offerings are prepared by families.',
		eventDate: '2027-06-12',
		season: null
	}
};

function createFormData(overrides: Record<string, string> = {}): FormData {
	const formData = new FormData();

	formData.set('festivalId', FESTIVAL_ID);
	formData.set('name', 'River Blessing Ceremony');
	formData.set('description', '');
	formData.set('howItIsCelebrated', '');
	formData.set('eventDate', '');
	formData.set('season', '');
	formData.set('note', '');

	for (const [key, value] of Object.entries(overrides)) {
		formData.set(key, value);
	}

	return formData;
}

function createEvent({
	profile,
	formData = createFormData()
}: {
	profile: UserProfile | null;
	formData?: FormData;
}) {
	ensureUserProfileMock.mockResolvedValue(profile);

	return {
		params: { id: FESTIVAL_ID },
		request: new Request(`http://localhost/calendar/${FESTIVAL_ID}`, {
			method: 'POST',
			body: formData
		}),
		url: new URL(`http://localhost/calendar/${FESTIVAL_ID}`),
		locals: {
			safeGetSession: vi
				.fn()
				.mockResolvedValue(
					profile
						? { session: { user: { id: profile.id } }, user: { id: profile.id } }
						: { session: null, user: null }
				),
			supabase: { marker: 'request-scoped-client' }
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('edit-suggestion action on /calendar/[id]', () => {
	it('stores a valid edit suggestion scoped to the festival community', async () => {
		vi.mocked(getFestivalForSuggestion).mockResolvedValue(target);
		vi.mocked(createFestivalEditSuggestion).mockResolvedValue(undefined);

		const result = await actions.edit(createEvent({ profile: userProfile }) as never);

		expect(result).toEqual({
			suggestionSuccess:
				'Thank you. Your suggested edit has been submitted for the community steward to review.'
		});
		// The community comes from the target festival, never from the form.
		expect(createFestivalEditSuggestion).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			userProfile.id,
			COMMUNITY_ID,
			expect.objectContaining({
				festivalId: FESTIVAL_ID,
				name: 'River Blessing Ceremony',
				description: null
			})
		);
	});

	it('stores a partial edit suggestion with unchanged fields as null', async () => {
		vi.mocked(getFestivalForSuggestion).mockResolvedValue(target);
		vi.mocked(createFestivalEditSuggestion).mockResolvedValue(undefined);
		// Only the name is changed; every other field is left empty.
		const formData = createFormData({
			name: 'River Blessing Ceremony',
			description: '',
			howItIsCelebrated: '',
			eventDate: '',
			season: ''
		});

		const result = await actions.edit(
			createEvent({ profile: userProfile, formData }) as never
		);

		expect(result).toEqual({
			suggestionSuccess:
				'Thank you. Your suggested edit has been submitted for the community steward to review.'
		});
		// Unchanged fields are stored as null so the steward review applies
		// only the proposed change; the database must accept the nulls.
		expect(createFestivalEditSuggestion).toHaveBeenCalledWith(
			{ marker: 'request-scoped-client' },
			userProfile.id,
			COMMUNITY_ID,
			{
				festivalId: FESTIVAL_ID,
				name: 'River Blessing Ceremony',
				description: null,
				howItIsCelebrated: null,
				eventDate: null,
				season: null,
				note: null
			}
		);
	});

	it('rejects a submission where no field is changed', async () => {
		vi.mocked(getFestivalForSuggestion).mockResolvedValue(target);
		const formData = createFormData({ name: '' });

		const result = (await actions.edit(
			createEvent({ profile: userProfile, formData }) as never
		)) as { status: number; data: { errors: { field: string }[] } };

		expect(result.status).toBe(400);
		expect(result.data.errors[0]?.field).toBe('noChanges');
		expect(createFestivalEditSuggestion).not.toHaveBeenCalled();
	});

	it('rejects a submission with both a date and a season', async () => {
		vi.mocked(getFestivalForSuggestion).mockResolvedValue(target);
		const formData = createFormData({ eventDate: '2027-07-01', season: 'Around July' });

		const result = (await actions.edit(
			createEvent({ profile: userProfile, formData }) as never
		)) as { status: number; data: { errors: { field: string }[] } };

		expect(result.status).toBe(400);
		expect(result.data.errors[0]?.field).toBe('eventDate');
		expect(createFestivalEditSuggestion).not.toHaveBeenCalled();
	});

	it('rejects a non-user role attempting the ordinary-user suggestion action', async () => {
		const result = (await actions.edit(
			createEvent({ profile: stewardProfile }) as never
		)) as { status: number };

		expect(result.status).toBe(403);
		expect(getFestivalForSuggestion).not.toHaveBeenCalled();
		expect(createFestivalEditSuggestion).not.toHaveBeenCalled();
	});

	it('returns 404 for an unknown target festival', async () => {
		vi.mocked(getFestivalForSuggestion).mockResolvedValue(null);

		const result = (await actions.edit(
			createEvent({ profile: userProfile }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(404);
		expect(createFestivalEditSuggestion).not.toHaveBeenCalled();
	});

	it('returns a friendly failure when the insert is rejected', async () => {
		vi.mocked(getFestivalForSuggestion).mockResolvedValue(target);
		vi.mocked(createFestivalEditSuggestion).mockRejectedValue(
			new FestivalSuggestionRepositoryError('We could not submit your suggestion.')
		);

		const result = (await actions.edit(
			createEvent({ profile: userProfile }) as never
		)) as { status: number; data: { message: string } };

		expect(result.status).toBe(400);
		expect(result.data.message).toBe('We could not submit your suggestion.');
	});

	it('redirects an unauthenticated submission attempt and stores nothing', async () => {
		await expect(
			actions.edit(createEvent({ profile: null }) as never)
		).rejects.toMatchObject({ status: 303 });

		expect(createFestivalEditSuggestion).not.toHaveBeenCalled();
	});
});

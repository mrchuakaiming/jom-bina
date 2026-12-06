/**
 * Tests for the server-side festival image upload helper.
 */
import { describe, expect, it, vi } from 'vitest';

import {
	FestivalImageValidationError,
	uploadFestivalImage
} from '../../../src/lib/server/festival-image';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

function createImageFile(type: string, sizeBytes: number): File {
	const content = new Uint8Array(sizeBytes);
	return new File([content], 'festival-image', { type });
}

function createStorageMock(uploadResult: { error: unknown }) {
	return {
		storage: {
			from: vi.fn().mockReturnValue({
				upload: vi.fn().mockResolvedValue(uploadResult)
			})
		}
	};
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('uploadFestivalImage', () => {
	it('returns null when no file was selected', async () => {
		const supabase = createStorageMock({ error: null });
		const result = await uploadFestivalImage(supabase as never, null, COMMUNITY_ID);
		expect(result).toBeNull();
	});

	it('returns null for an empty file selection', async () => {
		const supabase = createStorageMock({ error: null });
		const result = await uploadFestivalImage(
			supabase as never,
			createImageFile('image/png', 0),
			COMMUNITY_ID
		);
		expect(result).toBeNull();
	});

	it('uploads a valid image into the community folder and returns its path', async () => {
		const supabase = createStorageMock({ error: null });
		const upload = supabase.storage.from('public-images').upload as ReturnType<typeof vi.fn>;

		const result = await uploadFestivalImage(
			supabase as never,
			createImageFile('image/png', 100),
			COMMUNITY_ID
		);

		expect(result).toMatch(new RegExp(`^${COMMUNITY_ID}/[0-9a-f-]{36}\\.png$`));
		expect(upload).toHaveBeenCalledWith(
			expect.stringMatching(new RegExp(`^${COMMUNITY_ID}/`)),
			expect.any(Object),
			{ contentType: 'image/png' }
		);
	});

	it('rejects a file type outside the allowed image types', async () => {
		const supabase = createStorageMock({ error: null });

		await expect(
			uploadFestivalImage(
				supabase as never,
				createImageFile('application/pdf', 100),
				COMMUNITY_ID
			)
		).rejects.toThrow(FestivalImageValidationError);
	});

	it('rejects a file larger than 5 MiB', async () => {
		const supabase = createStorageMock({ error: null });

		await expect(
			uploadFestivalImage(
				supabase as never,
				createImageFile('image/jpeg', 5 * 1024 * 1024 + 1),
				COMMUNITY_ID
			)
		).rejects.toThrow(FestivalImageValidationError);
	});

	it('throws a clear error when the storage upload fails', async () => {
		const supabase = createStorageMock({ error: { message: 'storage down' } });

		await expect(
			uploadFestivalImage(supabase as never, createImageFile('image/webp', 100), COMMUNITY_ID)
		).rejects.toThrow('Unable to store the festival image. Please try again.');
	});
});

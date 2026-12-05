/**
 * Tests for public image URL building.
 */
import { describe, expect, it } from 'vitest';

import { buildPublicImageUrl } from '../../src/lib/domain/public-image';

describe('buildPublicImageUrl', () => {
	it('builds a public storage URL for an image path', () => {
		const url = buildPublicImageUrl(
			'https://example.supabase.co',
			'10000000-0000-4000-8000-000000000001/product.jpg'
		);

		expect(url).toBe(
			'https://example.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000001/product.jpg'
		);
	});

	it('URL-encodes reserved characters in each path segment', () => {
		const url = buildPublicImageUrl(
			'https://example.supabase.co',
			'10000000-0000-4000-8000-000000000001/wood carving #1.png'
		);

		expect(url).toBe(
			'https://example.supabase.co/storage/v1/object/public/public-images/10000000-0000-4000-8000-000000000001/wood%20carving%20%231.png'
		);
	});

	it('removes trailing slashes from the Supabase URL', () => {
		const url = buildPublicImageUrl('https://example.supabase.co/', 'folder/image.jpg');

		expect(url).toBe(
			'https://example.supabase.co/storage/v1/object/public/public-images/folder/image.jpg'
		);
	});
});

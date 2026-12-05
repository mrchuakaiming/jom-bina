/**
 * Server-only product image uploads to the public-images Storage bucket.
 *
 * Uploads go through the cookie-aware Supabase client so Row Level Security
 * confines stewards to their own community folder; this module only adds the
 * server-side type and size validation the storage bucket also enforces.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

/** A validation error tied to the uploaded product image. */
export class ProductImageValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ProductImageValidationError';
	}
}

/** Storage bucket that holds all public community images. */
const PUBLIC_IMAGES_BUCKET = 'public-images';

/** Maximum accepted upload size, matching the bucket's 5 MiB limit. */
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;

/** Accepted image types, matching the bucket's allowed MIME types. */
const ALLOWED_IMAGE_TYPES = new Map<string, string>([
	['image/jpeg', 'jpg'],
	['image/png', 'png'],
	['image/webp', 'webp']
]);

/**
 * Uploads a steward-supplied product image into the community's bucket folder.
 *
 * The object path starts with the community ID, which is what the Storage
 * policies require and what {@link import('#lib/domain/product-validation.js').validateProductInput}
 * accepts as an image path.
 *
 * @param supabase - Cookie-aware server Supabase client.
 * @param file - The uploaded file from a multipart form submission.
 * @param communityId - Trusted community ID from the authenticated profile.
 * @returns The bucket-relative object path for the stored image.
 * @throws ProductImageValidationError for an oversized or wrong-type file.
 * @throws Error when the storage upload itself fails.
 */
export async function uploadProductImage(
	supabase: SupabaseClient,
	file: unknown,
	communityId: string
): Promise<string | null> {
	if (!(file instanceof File) || file.size === 0) {
		return null;
	}

	const fileExtension = ALLOWED_IMAGE_TYPES.get(file.type);

	if (fileExtension === undefined) {
		throw new ProductImageValidationError('Choose a JPEG, PNG, or WebP image.');
	}

	if (file.size > MAX_UPLOAD_SIZE_BYTES) {
		throw new ProductImageValidationError('The image must be 5 MiB or smaller.');
	}

	const objectPath = `${communityId}/${crypto.randomUUID()}.${fileExtension}`;
	const { error } = await supabase.storage
		.from(PUBLIC_IMAGES_BUCKET)
		.upload(objectPath, file, { contentType: file.type });

	if (error) {
		throw new Error('Unable to store the product image. Please try again.');
	}

	return objectPath;
}

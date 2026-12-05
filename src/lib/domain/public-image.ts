/**
 * Public image URL building for the shared public-images Storage bucket.
 */

/** Name of the Supabase Storage bucket holding all public community images. */
export const PUBLIC_IMAGES_BUCKET = 'public-images';

/**
 * Builds the public read URL for an image in the shared public images bucket.
 *
 * Path segments are URL-encoded individually so file names containing reserved
 * characters such as spaces still resolve to the correct object.
 *
 * @param supabaseUrl - Base URL of the Supabase project, without a trailing slash.
 * @param imagePath - Bucket-relative object path, for example a community folder and file name.
 * @returns The public read URL for the image object.
 */
export function buildPublicImageUrl(supabaseUrl: string, imagePath: string): string {
	const normalizedBaseUrl = supabaseUrl.replace(/\/+$/, '');
	const encodedPath = imagePath
		.split('/')
		.map((segment) => encodeURIComponent(segment))
		.join('/');

	return `${normalizedBaseUrl}/storage/v1/object/public/${PUBLIC_IMAGES_BUCKET}/${encodedPath}`;
}

/** Fields a steward may submit when creating or editing a product. */
export type ProductInput = {
	name: string;
	description: string;
	communityStory: string;
	category: string;
	priceLabel: string;
	imagePath: string | null;
};

/** A validation error tied to the submitted product field. */
export class ProductValidationError extends Error {
	constructor(
		message: string,
		public readonly field: keyof ProductInput | 'productId' | 'communityId'
	) {
		super(message);
		this.name = 'ProductValidationError';
	}
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Checks whether a string is a UUID accepted for product and community IDs.
 */
export function isProductUuid(value: string): boolean {
	return UUID_PATTERN.test(value);
}

/**
 * Validates product form data and attaches the trusted community scope.
 * Browser-supplied community IDs are ignored; image paths must be inside the
 * steward's community folder in the configured public image bucket.
 *
 * @param value - Untrusted form or request data. A `FormData` instance is read
 * field by field; a plain object is read by property.
 * @param communityId - Community ID from the authenticated steward profile.
 * @returns Validated product values with the trusted community ID.
 * @throws ProductValidationError when a required value or image path is invalid.
 */
export function validateProductInput(
	value: unknown,
	communityId: string
): ProductInput & { communityId: string } {
	if (!isProductUuid(communityId)) {
		throw new ProductValidationError('The linked community is invalid.', 'communityId');
	}

	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new ProductValidationError('Enter valid product details.', 'name');
	}

	// FormData fields are not object properties in every runtime, so they must
	// be read through .get(); plain objects read by property access.
	const isFormData =
		typeof FormData !== 'undefined' &&
		value instanceof FormData &&
		typeof (value as FormData).get === 'function';

	const input: Record<string, unknown> = isFormData
		? {
				name: (value as FormData).get('name'),
				description: (value as FormData).get('description'),
				communityStory: (value as FormData).get('communityStory'),
				category: (value as FormData).get('category'),
				priceLabel: (value as FormData).get('priceLabel'),
				imagePath: (value as FormData).get('imagePath')
			}
		: (value as Record<string, unknown>);

	const name = readRequiredText(input.name, 'name', 120);
	const description = readRequiredText(input.description, 'description', 3000);
	const communityStory = readRequiredText(input.communityStory, 'communityStory', 3000);
	const category = readRequiredText(input.category, 'category', 80);
	const priceLabel = readRequiredText(input.priceLabel, 'priceLabel', 80);
	const imagePath = readImagePath(input.imagePath, communityId);

	return {
		name,
		description,
		communityStory,
		category,
		priceLabel,
		imagePath,
		communityId
	};
}

function readRequiredText(
	value: unknown,
	field: keyof ProductInput,
	maximumLength: number
): string {
	if (typeof value !== 'string') {
		throw new ProductValidationError('This field is required.', field);
	}

	const normalizedValue = value.trim();

	if (normalizedValue.length === 0) {
		throw new ProductValidationError('This field is required.', field);
	}

	if (normalizedValue.length > maximumLength) {
		throw new ProductValidationError(`This field must be ${maximumLength} characters or fewer.`, field);
	}

	return normalizedValue;
}

function readImagePath(value: unknown, communityId: string): string | null {
	if (value === undefined || value === null || value === '') {
		return null;
	}

	if (typeof value !== 'string') {
		throw new ProductValidationError('Choose a valid product image.', 'imagePath');
	}

	const normalizedPath = value.trim();
	const pathSegments = normalizedPath.split('/');

	if (
		normalizedPath.length > 500 ||
		pathSegments.length < 2 ||
		pathSegments[0] !== communityId ||
		pathSegments.some((segment) => segment.length === 0 || segment === '.' || segment === '..') ||
		normalizedPath.includes('\\')
	) {
		throw new ProductValidationError('Choose an image stored in this community folder.', 'imagePath');
	}

	return normalizedPath;
}

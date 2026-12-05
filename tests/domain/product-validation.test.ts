/**
 * Tests for product input validation.
 */
import { describe, expect, it } from 'vitest';

import { ProductValidationError, validateProductInput } from '../../src/lib/domain/product-validation';

/* -------------------------------------------------------------------------- */
/* Fixtures                                                                   */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

const validInput = {
	name: 'Carved figure',
	description: 'A description.',
	communityStory: 'A community story.',
	category: 'Crafts',
	priceLabel: 'Demo only — not for sale',
	imagePath: null
};

function createFormData(values: Record<string, string>): FormData {
	const formData = new FormData();

	for (const [field, value] of Object.entries(values)) {
		formData.set(field, value);
	}

	return formData;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('validateProductInput', () => {
	it('validates a FormData submission with all required fields', () => {
		const formData = createFormData({
			name: validInput.name,
			description: validInput.description,
			communityStory: validInput.communityStory,
			category: validInput.category,
			priceLabel: validInput.priceLabel
		});

		const result = validateProductInput(formData, COMMUNITY_ID);

		expect(result.name).toBe(validInput.name);
		expect(result.description).toBe(validInput.description);
		expect(result.communityStory).toBe(validInput.communityStory);
		expect(result.category).toBe(validInput.category);
		expect(result.priceLabel).toBe(validInput.priceLabel);
		expect(result.imagePath).toBeNull();
		expect(result.communityId).toBe(COMMUNITY_ID);
	});

	it('reads FormData fields that are not object properties', () => {
		const formData = createFormData({
			name: 'Set through the API',
			description: validInput.description,
			communityStory: validInput.communityStory,
			category: validInput.category,
			priceLabel: validInput.priceLabel
		});

		// Regression: Node runtimes do not expose FormData entries as object
		// properties, so property access alone reports the field as missing.
		expect(Object.hasOwn(formData, 'name')).toBe(false);

		const result = validateProductInput(formData, COMMUNITY_ID);

		expect(result.name).toBe('Set through the API');
		expect(result.description).toBe(validInput.description);
	});

	it('rejects a missing name from FormData', () => {
		const formData = createFormData({
			description: validInput.description,
			communityStory: validInput.communityStory,
			category: validInput.category,
			priceLabel: validInput.priceLabel
		});

		expect(() => validateProductInput(formData, COMMUNITY_ID)).toThrow(ProductValidationError);
	});

	it('validates a plain object submission', () => {
		const result = validateProductInput(validInput, COMMUNITY_ID);

		expect(result.name).toBe(validInput.name);
		expect(result.communityId).toBe(COMMUNITY_ID);
	});

	it('rejects a blank required field', () => {
		expect(() =>
			validateProductInput({ ...validInput, name: '   ' }, COMMUNITY_ID)
		).toThrow(ProductValidationError);
	});

	it('rejects an invalid community ID', () => {
		expect(() => validateProductInput(validInput, 'not-a-uuid')).toThrow(ProductValidationError);
	});
});

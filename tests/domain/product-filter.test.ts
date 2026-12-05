/**
 * Tests for marketplace product filtering.
 */
import { describe, expect, it } from 'vitest';

import {
	collectProductCategories,
	collectProductCommunities,
	filterMarketplaceProducts
} from '../../src/lib/domain/product-filter';
import type { ProductSummary } from '../../src/lib/features/marketplace/marketplace.types';

/* -------------------------------------------------------------------------- */
/* Fixtures                                                                   */
/* -------------------------------------------------------------------------- */

function product(id: string, category: string, communityName: string): ProductSummary {
	return {
		id,
		name: `Product ${id}`,
		priceLabel: 'Demo only — not for sale',
		category,
		communityName,
		imageUrl: null
	};
}

const products = [
	product('1', 'Crafts', 'Mah Meri'),
	product('2', 'Crafts', 'Semai'),
	product('3', 'Food', 'Mah Meri'),
	product('4', 'Clothing', 'Temuan')
];

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('filterMarketplaceProducts', () => {
	it('returns every product when no filter is selected', () => {
		expect(filterMarketplaceProducts(products, '', '')).toEqual(products);
	});

	it('returns only products in the selected category', () => {
		const result = filterMarketplaceProducts(products, 'Crafts', '');

		expect(result.map((item) => item.id)).toEqual(['1', '2']);
	});

	it('matches categories case-insensitively', () => {
		const result = filterMarketplaceProducts(products, '  crafts ', '');

		expect(result.map((item) => item.id)).toEqual(['1', '2']);
	});

	it('returns only products from the selected community', () => {
		const result = filterMarketplaceProducts(products, '', 'Mah Meri');

		expect(result.map((item) => item.id)).toEqual(['1', '3']);
	});

	it('returns only products matching both filters together', () => {
		const result = filterMarketplaceProducts(products, 'Crafts', 'Mah Meri');

		expect(result.map((item) => item.id)).toEqual(['1']);
	});

	it('returns no products when nothing matches the combination', () => {
		const result = filterMarketplaceProducts(products, 'Food', 'Temuan');

		expect(result).toEqual([]);
	});
});

describe('collectProductCategories', () => {
	it('returns sorted distinct categories', () => {
		expect(collectProductCategories(products)).toEqual(['Clothing', 'Crafts', 'Food']);
	});

	it('returns an empty list when there are no products', () => {
		expect(collectProductCategories([])).toEqual([]);
	});
});

describe('collectProductCommunities', () => {
	it('returns sorted distinct communities', () => {
		expect(collectProductCommunities(products)).toEqual(['Mah Meri', 'Semai', 'Temuan']);
	});

	it('returns an empty list when there are no products', () => {
		expect(collectProductCommunities([])).toEqual([]);
	});
});

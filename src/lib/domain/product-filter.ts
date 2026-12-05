/**
 * Category and community filtering for the marketplace listing.
 */
import type { ProductSummary } from '#lib/features/marketplace/marketplace.types.js';

/**
 * Filters products by category and community name.
 *
 * Both filters are optional; an unset filter (empty string) matches every
 * product. When both filters are set, a product must match both to be
 * included. Comparison is case-insensitive and trims surrounding whitespace
 * so filter selections behave the same regardless of letter case.
 *
 * @param products - Products from the marketplace server load.
 * @param categoryFilter - Selected category, or an empty string for all.
 * @param communityFilter - Selected community name, or an empty string for all.
 * @returns The products matching the active filters, preserving order.
 */
export function filterMarketplaceProducts(
	products: ProductSummary[],
	categoryFilter: string,
	communityFilter: string
): ProductSummary[] {
	const normalizedCategory = categoryFilter.trim().toLowerCase();
	const normalizedCommunity = communityFilter.trim().toLowerCase();

	return products.filter((product) => {
		const matchesCategory =
			normalizedCategory.length === 0 ||
			product.category.trim().toLowerCase() === normalizedCategory;
		const matchesCommunity =
			normalizedCommunity.length === 0 ||
			product.communityName.trim().toLowerCase() === normalizedCommunity;

		return matchesCategory && matchesCommunity;
	});
}

/**
 * Collects the distinct categories of the given products in first-seen order.
 *
 * @param products - Products from the marketplace server load.
 * @returns Sorted unique category names for the category filter options.
 */
export function collectProductCategories(products: ProductSummary[]): string[] {
	const categories = new Set<string>();

	for (const product of products) {
		if (product.category.trim().length > 0) {
			categories.add(product.category.trim());
		}
	}

	return [...categories].sort((first, second) => first.localeCompare(second));
}

/**
 * Collects the distinct community names of the given products in first-seen
 * order.
 *
 * @param products - Products from the marketplace server load.
 * @returns Sorted unique community names for the community filter options.
 */
export function collectProductCommunities(products: ProductSummary[]): string[] {
	const communities = new Set<string>();

	for (const product of products) {
		if (product.communityName.trim().length > 0) {
			communities.add(product.communityName.trim());
		}
	}

	return [...communities].sort((first, second) => first.localeCompare(second));
}

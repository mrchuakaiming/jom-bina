/**
 * ViewModel for the marketplace listing page: filters and derived lists.
 */
import {
	collectProductCategories,
	collectProductCommunities,
	filterMarketplaceProducts
} from '#lib/domain/product-filter.js';
import type { ProductSummary } from './marketplace.types';

/**
 * Manages the category and community filters for the marketplace listing.
 *
 * @param products - Catalogue snapshot from the marketplace server load; the
 * catalogue does not change while the page is open.
 */
export function createMarketplaceViewModel(products: ProductSummary[]) {
	let categoryFilter = $state('');
	let communityFilter = $state('');

	const categories = $derived(collectProductCategories(products));
	const communities = $derived(collectProductCommunities(products));
	const filteredProducts = $derived(
		filterMarketplaceProducts(products, categoryFilter, communityFilter)
	);
	const hasActiveFilters = $derived(
		categoryFilter.trim().length > 0 || communityFilter.trim().length > 0
	);

	return {
		get categoryFilter() {
			return categoryFilter;
		},
		set categoryFilter(value: string) {
			categoryFilter = value;
		},
		get communityFilter() {
			return communityFilter;
		},
		set communityFilter(value: string) {
			communityFilter = value;
		},
		get categories() {
			return categories;
		},
		get communities() {
			return communities;
		},
		get filteredProducts() {
			return filteredProducts;
		},
		get hasActiveFilters() {
			return hasActiveFilters;
		},
		clearFilters() {
			categoryFilter = '';
			communityFilter = '';
		}
	};
}

export type MarketplaceViewModel = ReturnType<typeof createMarketplaceViewModel>;

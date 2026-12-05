/** Product information shown on the marketplace listing. */
export type ProductSummary = {
	id: string;
	name: string;
	priceLabel: string;
	category: string;
	communityName: string;
	imageUrl: string | null;
};

/** Full product information shown on the marketplace detail page. */
export type ProductDetail = ProductSummary & {
	description: string;
	communityStory: string;
};

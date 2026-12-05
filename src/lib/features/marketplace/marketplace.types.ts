/** Product information shown on the marketplace listing. */
export type ProductSummary = {
	id: string;
	name: string;
	priceLabel: string;
	category: string;
	communityName: string;
	imageUrl: string | null;
};

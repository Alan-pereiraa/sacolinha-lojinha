export const storeTag = (slug: string) => `store:${slug.toLowerCase()}`;
export const productsTag = (storeId: string) => `products:${storeId}`;

export const STOREFRONT_PAGE_SIZE = 20;
export const STOREFRONT_REVALIDATE_SECONDS = 600;

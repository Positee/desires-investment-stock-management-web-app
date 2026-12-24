export const PACKAGE_TYPES = ["bag", "item", "bottle", "carton", "pack", "crate"] as const;

export type PackageType = (typeof PACKAGE_TYPES)[number];

export const PRODUCT_STATUSES = ["active", "archived"] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const PRODUCT_NAME_MAX_LENGTH = 120;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 1000;
export const FEED_CODE_MAX_LENGTH = 40;
export const CATEGORY_NAME_MAX_LENGTH = 60;

export const MAX_PICTURE_BYTES = 500_000;
export const PICTURE_MAX_DIMENSION = 1000;
export const PICTURE_CONTENT_TYPE = "image/jpeg";

const PRODUCT_CODE_PREFIX = "PRD-";
const PRODUCT_CODE_PATTERN = /^prd-?0*(\d{1,9})$/i;

export function formatQuantity(quantity: number, packageType: PackageType) {
  return `${quantity.toLocaleString("en-NG")} ${packageType}${quantity === 1 ? "" : "s"}`;
}

type PackageStock = {
  packageType: PackageType;
  productCount: number;
  quantity: number;
  costKobo: number;
  sellingKobo: number;
};

export function summariseStock(packages: PackageStock[]) {
  return {
    totalProducts: packages.reduce((total, { productCount }) => total + productCount, 0),
    costKobo: packages.reduce((total, { costKobo }) => total + costKobo, 0),
    sellingKobo: packages.reduce((total, { sellingKobo }) => total + sellingKobo, 0),
    quantities: packages.map(({ packageType, quantity }) => ({ packageType, quantity })),
  };
}

export function formatPackageType(packageType: PackageType) {
  return packageType[0].toUpperCase() + packageType.slice(1);
}

export function formatProductCode(productId: number) {
  return `${PRODUCT_CODE_PREFIX}${String(productId).padStart(4, "0")}`;
}

export function parseProductCode(text: string) {
  const match = PRODUCT_CODE_PATTERN.exec(text.trim());
  return match ? Number(match[1]) : null;
}

export function productPictureUrl(productId: number, pictureUpdatedAt: Date) {
  return `/api/products/${productId}/picture?v=${pictureUpdatedAt.getTime()}`;
}

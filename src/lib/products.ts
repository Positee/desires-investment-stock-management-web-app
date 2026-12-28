export const PRODUCT_STATUSES = ["active", "archived"] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const PRODUCT_NAME_MAX_LENGTH = 120;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 1000;
export const FEED_CODE_MAX_LENGTH = 40;
export const CATEGORY_NAME_MAX_LENGTH = 60;
export const PACKAGE_TYPE_MAX_LENGTH = 30;
export const MAX_STOCK_QUANTITY = 2_147_483_647;

export const MAX_PICTURE_BYTES = 500_000;
export const PICTURE_MAX_DIMENSION = 1000;
export const PICTURE_CONTENT_TYPE = "image/jpeg";

const PRODUCT_CODE_PREFIX = "PRD-";
const PRODUCT_CODE_PATTERN = /^prd-?0*(\d{1,9})$/i;

/** Units written as short symbols: shown as typed and never pluralised. */
const UNIT_SYMBOLS = new Set(["kg", "g", "l", "ml", "lb", "m", "cm", "mt", "ltr"]);

function pluralise(word: string) {
  if (/(s|x|z|ch|sh)$/.test(word)) return `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}

export function formatQuantity(quantity: number, packageType: string) {
  const unit = quantity === 1 || UNIT_SYMBOLS.has(packageType) ? packageType : pluralise(packageType);
  return `${quantity.toLocaleString("en-NG")} ${unit}`;
}

type PackageStock = {
  packageType: string;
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

export function formatPackageType(packageType: string) {
  if (!packageType || UNIT_SYMBOLS.has(packageType)) return packageType;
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

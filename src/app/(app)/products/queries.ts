import "server-only";
import { and, asc, count, eq, ilike, inArray, isNotNull, isNull, or, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  packageTypes,
  productPictures,
  products,
  purchaseItems,
  purchases,
  saleItems,
  supplierProducts,
  user,
} from "@/db/schema";
import { parseProductCode, summariseStock, type ProductStatus } from "@/lib/products";

export const PRODUCTS_PAGE_SIZE = 20;

type ProductsPageFilters = {
  search: string;
  categoryId: number | null;
  status: ProductStatus;
  page: number;
};

export function getProductOptions({ includeCost = false } = {}) {
  return db
    .select({
      id: products.id,
      name: products.name,
      packageType: products.packageType,
      salesPriceKobo: products.salesPriceKobo,
      stockQuantity: products.stockQuantity,
      ...(includeCost && { purchasePriceKobo: products.purchasePriceKobo }),
    })
    .from(products)
    .where(isNull(products.archivedAt))
    .orderBy(asc(products.name));
}

export function getActiveProductNames() {
  return db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(isNull(products.archivedAt))
    .orderBy(asc(products.name));
}

export function getInventory() {
  return db
    .select({
      id: products.id,
      name: products.name,
      packageType: products.packageType,
      purchasePriceKobo: products.purchasePriceKobo,
      salesPriceKobo: products.salesPriceKobo,
      stockQuantity: products.stockQuantity,
    })
    .from(products)
    .where(isNull(products.archivedAt))
    .orderBy(asc(products.name));
}

export function getPriceList() {
  return db
    .select({
      id: products.id,
      name: products.name,
      feedCode: products.feedCode,
      packageType: products.packageType,
      priceKobo: products.salesPriceKobo,
    })
    .from(products)
    .where(isNull(products.archivedAt))
    .orderBy(asc(products.name));
}

export async function getSupplierPriceList(supplierId: number) {
  const [linkedProduct] = await db
    .select({ productId: supplierProducts.productId })
    .from(supplierProducts)
    .where(eq(supplierProducts.supplierId, supplierId))
    .limit(1);
  const offered = db
    .select({ productId: supplierProducts.productId })
    .from(supplierProducts)
    .where(eq(supplierProducts.supplierId, supplierId));
  const bought = db
    .select({ productId: purchaseItems.productId })
    .from(purchaseItems)
    .innerJoin(purchases, eq(purchaseItems.purchaseId, purchases.id))
    .where(and(eq(purchases.supplierId, supplierId), eq(purchases.status, "completed")));
  return db
    .select({
      id: products.id,
      name: products.name,
      feedCode: products.feedCode,
      packageType: products.packageType,
      priceKobo: products.purchasePriceKobo,
    })
    .from(products)
    .where(
      and(
        isNull(products.archivedAt),
        linkedProduct ? or(inArray(products.id, offered), inArray(products.id, bought)) : undefined,
      ),
    )
    .orderBy(asc(products.feedCode), asc(products.name));
}

export function getCategoryOptions() {
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.name));
}

export async function getPackageTypes() {
  const rows = await db.select({ name: packageTypes.name }).from(packageTypes).orderBy(asc(packageTypes.name));
  return rows.map(({ name }) => name);
}

function searchCondition(search: string) {
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const codeId = parseProductCode(search);
  return or(
    ilike(products.name, pattern),
    ilike(products.feedCode, pattern),
    codeId ? eq(products.id, codeId) : undefined,
  );
}

export async function getProductsPage({ search, categoryId, status, page }: ProductsPageFilters) {
  const where = and(
    status === "archived" ? isNotNull(products.archivedAt) : isNull(products.archivedAt),
    categoryId ? eq(products.categoryId, categoryId) : undefined,
    search ? searchCondition(search) : undefined,
  );

  const [rows, stockByPackage] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        feedCode: products.feedCode,
        categoryName: categories.name,
        packageType: products.packageType,
        purchasePriceKobo: products.purchasePriceKobo,
        salesPriceKobo: products.salesPriceKobo,
        stockQuantity: products.stockQuantity,
        archivedAt: products.archivedAt,
        pictureUpdatedAt: productPictures.updatedAt,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(productPictures, eq(productPictures.productId, products.id))
      .where(where)
      .orderBy(asc(products.name))
      .limit(PRODUCTS_PAGE_SIZE)
      .offset((page - 1) * PRODUCTS_PAGE_SIZE),
    db
      .select({
        packageType: products.packageType,
        productCount: count(),
        quantity: sum(products.stockQuantity).mapWith(Number),
        costKobo: sum(sql`${products.stockQuantity} * ${products.purchasePriceKobo}`).mapWith(Number),
        sellingKobo: sum(sql`${products.stockQuantity} * ${products.salesPriceKobo}`).mapWith(Number),
      })
      .from(products)
      .where(where)
      .groupBy(products.packageType)
      .orderBy(asc(products.packageType)),
  ]);

  return { rows, ...summariseStock(stockByPackage) };
}

export async function getProduct(productId: number) {
  const [product] = await db
    .select({
      id: products.id,
      name: products.name,
      feedCode: products.feedCode,
      description: products.description,
      categoryId: products.categoryId,
      categoryName: categories.name,
      packageType: products.packageType,
      purchasePriceKobo: products.purchasePriceKobo,
      salesPriceKobo: products.salesPriceKobo,
      stockQuantity: products.stockQuantity,
      archivedAt: products.archivedAt,
      createdAt: products.createdAt,
      createdBy: user.name,
      pictureUpdatedAt: productPictures.updatedAt,
    })
    .from(products)
    .innerJoin(user, eq(products.createdById, user.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(productPictures, eq(productPictures.productId, products.id))
    .where(eq(products.id, productId));
  return product;
}

export async function hasProductHistory(productId: number, executor: Pick<typeof db, "select"> = db) {
  const [soldLine] = await executor
    .select({ id: saleItems.id })
    .from(saleItems)
    .where(eq(saleItems.productId, productId))
    .limit(1);
  const [boughtLine] = await executor
    .select({ id: purchaseItems.id })
    .from(purchaseItems)
    .where(eq(purchaseItems.productId, productId))
    .limit(1);
  return Boolean(soldLine || boughtLine);
}

export async function getProductPicture(productId: number) {
  const [picture] = await db
    .select({ data: productPictures.data })
    .from(productPictures)
    .where(eq(productPictures.productId, productId));
  return picture?.data;
}

"use server";

import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isForeignKeyViolation, isUniqueViolation } from "@/db/errors";
import { categories, packageTypes, productPictures, products } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { ROLES } from "@/lib/permissions";
import { PICTURE_ERROR, readPicture } from "@/lib/pictures";
import {
  CATEGORY_NAME_MAX_LENGTH,
  FEED_CODE_MAX_LENGTH,
  formatQuantity,
  MAX_STOCK_QUANTITY,
  PACKAGE_TYPE_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
} from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { balanceReason, nairaAmount, optionalText } from "@/lib/validation";
import { hasProductHistory } from "./queries";

const PACKAGE_TYPE_ERROR = "Choose how the product is packaged.";

const productDetails = {
  name: z
    .string()
    .trim()
    .min(1, "Enter the product name.")
    .max(PRODUCT_NAME_MAX_LENGTH, `Keep the name under ${PRODUCT_NAME_MAX_LENGTH} characters.`),
  feedCode: optionalText(FEED_CODE_MAX_LENGTH, "product code"),
  description: z
    .string()
    .trim()
    .max(
      PRODUCT_DESCRIPTION_MAX_LENGTH,
      `Keep the description under ${PRODUCT_DESCRIPTION_MAX_LENGTH} characters.`,
    )
    .optional()
    .transform((value) => value || null),
  categoryId: z
    .number()
    .int()
    .positive()
    .nullish()
    .transform((value) => value ?? null),
  packageType: z.string().min(1, PACKAGE_TYPE_ERROR),
  purchasePrice: nairaAmount("Enter a valid purchase price, like 12,500.00."),
  salesPrice: nairaAmount("Enter a valid selling price, like 12,500.00."),
};

const productInput = z.object({
  ...productDetails,
  picture: z.instanceof(Blob).nullish(),
});

const productUpdateInput = z.object({
  ...productDetails,
  picture: z.union([z.instanceof(Blob), z.enum(["keep", "remove"])]),
});

const categoryInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the category name.")
    .max(CATEGORY_NAME_MAX_LENGTH, `Keep the name under ${CATEGORY_NAME_MAX_LENGTH} characters.`),
});

const PACKAGE_TYPE_PATTERN = /^[a-z0-9][a-z0-9 -]*[a-z]$/;
const PLURAL_PATTERN = /[^s]s$/;

const packageTypeInput = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter the package type.")
    .max(PACKAGE_TYPE_MAX_LENGTH, `Keep the package type under ${PACKAGE_TYPE_MAX_LENGTH} characters.`)
    .regex(PACKAGE_TYPE_PATTERN, "Use letters and numbers, ending with a letter, like tray or plastic box.")
    .refine((name) => !PLURAL_PATTERN.test(name), "Type the name for one, like tray instead of trays.")
    .transform((name) => name.replace(/\s+/g, " ")),
});

const stockInput = z.object({
  expectedStock: z.number().int().nonnegative(),
  newStock: z
    .string()
    .trim()
    .regex(/^(\d+|\d{1,3}(,\d{3})+)$/, "Enter a whole number, like 120. Use 0 if there is none.")
    .transform((value) => Number(value.replaceAll(",", "")))
    .refine((value) => value <= MAX_STOCK_QUANTITY, "That number is too large."),
  reason: balanceReason,
});

export type StockInput = z.input<typeof stockInput>;

const DUPLICATE_NAME_ERROR = "A product with this name already exists.";
const DUPLICATE_FEED_CODE_ERROR = "Another product already uses this product code.";
const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can change products.";
const ARCHIVED_STOCK_ERROR = "This product is archived. Restore it before editing its stock.";
const STOCK_SUPER_ADMIN_ONLY_ERROR = "Only a super admin can edit stock.";
const MISSING_PRODUCT_ERROR = "This product no longer exists.";

export type ProductOption = {
  id: number;
  name: string;
  packageType: string;
  salesPriceKobo: number;
  stockQuantity: number;
  purchasePriceKobo?: number;
};

export type CategoryOption = { id: number; name: string };

class ProductRejectedError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

function isProductId(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export async function createProduct(
  input: z.input<typeof productInput>,
): Promise<ActionResult<ProductOption>> {
  const currentUser = await getCurrentUser();
  const parsed = productInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the product details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { picture, purchasePrice, salesPrice, ...details } = parsed.data;
  const pictureData = picture ? await readPicture(picture) : null;
  if (picture && !pictureData) {
    return { ok: false, error: "Check the product details.", fieldErrors: { picture: PICTURE_ERROR } };
  }

  try {
    const product = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          ...details,
          purchasePriceKobo: purchasePrice,
          salesPriceKobo: salesPrice,
          createdById: currentUser.id,
        })
        .returning({
          id: products.id,
          name: products.name,
          packageType: products.packageType,
          salesPriceKobo: products.salesPriceKobo,
          stockQuantity: products.stockQuantity,
        });

      if (pictureData) {
        await tx.insert(productPictures).values({ productId: created.id, data: pictureData });
      }

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.productCreated,
        entityType: "product",
        entityId: created.id,
        changes: {
          ...details,
          purchasePriceKobo: purchasePrice,
          salesPriceKobo: salesPrice,
          hasPicture: Boolean(pictureData),
        },
      });

      return created;
    });

    return {
      ok: true,
      data: currentUser.role === ROLES.superAdmin ? { ...product, purchasePriceKobo: purchasePrice } : product,
    };
  } catch (error) {
    if (isUniqueViolation(error, "products_name_lower_unique")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { name: DUPLICATE_NAME_ERROR } };
    }
    if (isUniqueViolation(error, "products_feed_code_lower_unique")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { feedCode: DUPLICATE_FEED_CODE_ERROR } };
    }
    if (isForeignKeyViolation(error, "products_package_type_package_types_name_fk")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { packageType: PACKAGE_TYPE_ERROR } };
    }
    throw error;
  }
}

export async function updateProduct(
  productId: number,
  input: z.input<typeof productUpdateInput>,
): Promise<ActionResult<{ id: number }>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!isProductId(productId)) return { ok: false, error: MISSING_PRODUCT_ERROR };

  const parsed = productUpdateInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the product details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { picture, purchasePrice, salesPrice, ...details } = parsed.data;
  const newPictureData = picture instanceof Blob ? await readPicture(picture) : null;
  if (picture instanceof Blob && !newPictureData) {
    return { ok: false, error: "Check the product details.", fieldErrors: { picture: PICTURE_ERROR } };
  }

  const next = { ...details, purchasePriceKobo: purchasePrice, salesPriceKobo: salesPrice };

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          name: products.name,
          feedCode: products.feedCode,
          description: products.description,
          categoryId: products.categoryId,
          packageType: products.packageType,
          purchasePriceKobo: products.purchasePriceKobo,
          salesPriceKobo: products.salesPriceKobo,
          stockQuantity: products.stockQuantity,
        })
        .from(products)
        .where(eq(products.id, productId))
        .for("update");
      if (!current) throw new ProductRejectedError(MISSING_PRODUCT_ERROR);

      if (next.packageType !== current.packageType) {
        if (current.stockQuantity > 0 || (await hasProductHistory(productId, tx))) {
          throw new ProductRejectedError("Check the product details.", {
            packageType: "This product has stock or has been bought or sold, so its package can't change.",
          });
        }
      }

      const changes: Record<string, unknown> = Object.fromEntries(
        (Object.keys(next) as (keyof typeof next)[])
          .filter((field) => next[field] !== current[field])
          .map((field) => [field, { from: current[field], to: next[field] }]),
      );

      if (Object.keys(changes).length > 0) {
        await tx.update(products).set(next).where(eq(products.id, productId));
      }

      if (newPictureData) {
        await tx
          .insert(productPictures)
          .values({ productId, data: newPictureData })
          .onConflictDoUpdate({
            target: productPictures.productId,
            set: { data: newPictureData, updatedAt: new Date() },
          });
        changes.picture = "replaced";
      }

      if (picture === "remove") {
        const removed = await tx
          .delete(productPictures)
          .where(eq(productPictures.productId, productId))
          .returning({ id: productPictures.id });
        if (removed.length > 0) changes.picture = "removed";
      }

      if (Object.keys(changes).length === 0) return;

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.productUpdated,
        entityType: "product",
        entityId: productId,
        changes,
      });
    });

    return { ok: true, data: { id: productId } };
  } catch (error) {
    if (error instanceof ProductRejectedError) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    if (isUniqueViolation(error, "products_name_lower_unique")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { name: DUPLICATE_NAME_ERROR } };
    }
    if (isUniqueViolation(error, "products_feed_code_lower_unique")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { feedCode: DUPLICATE_FEED_CODE_ERROR } };
    }
    if (isForeignKeyViolation(error, "products_package_type_package_types_name_fk")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { packageType: PACKAGE_TYPE_ERROR } };
    }
    throw error;
  }
}

export async function setProductArchived(
  productId: number,
  archive: boolean,
): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!isProductId(productId)) return { ok: false, error: MISSING_PRODUCT_ERROR };

  await db.transaction(async (tx) => {
    const changed = await tx
      .update(products)
      .set({ archivedAt: archive ? new Date() : null })
      .where(
        and(
          eq(products.id, productId),
          archive ? isNull(products.archivedAt) : isNotNull(products.archivedAt),
        ),
      )
      .returning({ id: products.id });
    if (changed.length === 0) return;

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: archive ? AUDIT_ACTIONS.productArchived : AUDIT_ACTIONS.productRestored,
      entityType: "product",
      entityId: productId,
      changes: { archived: { from: !archive, to: archive } },
    });
  });

  refresh();
  return { ok: true, data: null };
}

export async function editProductStock(productId: number, input: StockInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: STOCK_SUPER_ADMIN_ONLY_ERROR };
  if (!isProductId(productId)) return { ok: false, error: MISSING_PRODUCT_ERROR };

  const parsed = stockInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the stock details.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const { expectedStock, newStock, reason } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          stockQuantity: products.stockQuantity,
          packageType: products.packageType,
          archivedAt: products.archivedAt,
        })
        .from(products)
        .where(eq(products.id, productId))
        .for("update");
      if (!current) throw new ProductRejectedError(MISSING_PRODUCT_ERROR);
      if (current.archivedAt) throw new ProductRejectedError(ARCHIVED_STOCK_ERROR);
      if (current.stockQuantity !== expectedStock) {
        throw new ProductRejectedError(
          `The stock changed to ${formatQuantity(current.stockQuantity, current.packageType)} while this was open. Check your count and enter it again.`,
        );
      }
      if (newStock === current.stockQuantity) {
        throw new ProductRejectedError("Check the stock details.", { newStock: "This is already the stock." });
      }

      await tx.update(products).set({ stockQuantity: newStock }).where(eq(products.id, productId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.productStockEdited,
        entityType: "product",
        entityId: productId,
        changes: { stockQuantity: { from: current.stockQuantity, to: newStock }, reason },
      });
    });
  } catch (error) {
    if (!(error instanceof ProductRejectedError)) throw error;
    refresh();
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
  }

  refresh();
  return { ok: true, data: null };
}

export async function createCategory(
  input: z.input<typeof categoryInput>,
): Promise<ActionResult<CategoryOption>> {
  const currentUser = await getCurrentUser();
  const parsed = categoryInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the category name.", fieldErrors: toFieldErrors(parsed.error) };
  }

  try {
    const category = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(categories)
        .values({ name: parsed.data.name, createdById: currentUser.id })
        .returning({ id: categories.id, name: categories.name });

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.categoryCreated,
        entityType: "category",
        entityId: created.id,
        changes: parsed.data,
      });

      return created;
    });

    return { ok: true, data: category };
  } catch (error) {
    if (isUniqueViolation(error, "categories_name_lower_unique")) {
      return {
        ok: false,
        error: "Check the category name.",
        fieldErrors: { name: "A category with this name already exists." },
      };
    }
    throw error;
  }
}

export async function createPackageType(
  input: z.input<typeof packageTypeInput>,
): Promise<ActionResult<{ name: string }>> {
  const currentUser = await getCurrentUser();
  const parsed = packageTypeInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the package type.", fieldErrors: toFieldErrors(parsed.error) };
  }

  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(packageTypes)
      .values({ name: parsed.data.name, createdById: currentUser.id })
      .onConflictDoNothing({ target: packageTypes.name })
      .returning({ id: packageTypes.id });
    if (!created) return;

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.packageTypeCreated,
      entityType: "package_type",
      entityId: created.id,
      changes: parsed.data,
    });
  });

  refresh();
  return { ok: true, data: parsed.data };
}

"use server";

import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { categories, productPictures, products } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { ROLES } from "@/lib/permissions";
import {
  CATEGORY_NAME_MAX_LENGTH,
  MAX_PICTURE_BYTES,
  PACKAGE_TYPES,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_NAME_MAX_LENGTH,
  type PackageType,
} from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { nairaAmount } from "@/lib/validation";
import { hasProductHistory } from "./queries";

const productDetails = {
  name: z
    .string()
    .trim()
    .min(1, "Enter the product name.")
    .max(PRODUCT_NAME_MAX_LENGTH, `Keep the name under ${PRODUCT_NAME_MAX_LENGTH} characters.`),
  feedCode: z.string().trim().max(40, "Keep the feed code under 40 characters.").optional().transform((value) => value || null),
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
  packageType: z.enum(PACKAGE_TYPES, "Choose how the product is packaged."),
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

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const PICTURE_ERROR = "That picture couldn't be used. Choose a JPG, PNG or WebP photo.";
const DUPLICATE_NAME_ERROR = "A product with this name already exists.";
const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can change products.";
const MISSING_PRODUCT_ERROR = "This product no longer exists.";

export type ProductOption = {
  id: number;
  name: string;
  packageType: PackageType;
  purchasePriceKobo: number;
  salesPriceKobo: number;
  stockQuantity: number;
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

async function readPicture(picture: Blob) {
  if (picture.size === 0 || picture.size > MAX_PICTURE_BYTES) return null;
  const data = Buffer.from(await picture.arrayBuffer());
  return JPEG_SIGNATURE.every((byte, index) => data[index] === byte) ? data : null;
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
    const product = db.transaction((tx) => {
      const created = tx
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
        purchasePriceKobo: products.purchasePriceKobo,
          salesPriceKobo: products.salesPriceKobo,
          stockQuantity: products.stockQuantity,
        })
        .get();

      if (pictureData) {
        tx.insert(productPictures).values({ productId: created.id, data: pictureData }).run();
      }

      recordAudit(tx, {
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

    return { ok: true, data: product };
  } catch (error) {
    if (isUniqueViolation(error, "products_name_lower_unique")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { name: DUPLICATE_NAME_ERROR } };
    }
    if (isUniqueViolation(error, "products_feed_code_lower_unique")) {
      return { ok: false, error: "Check the product details.", fieldErrors: { feedCode: "That feed code is already assigned to another product." } };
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
    db.transaction((tx) => {
      const current = tx
        .select({
          name: products.name,
          feedCode: products.feedCode,
          description: products.description,
          categoryId: products.categoryId,
          packageType: products.packageType,
          purchasePriceKobo: products.purchasePriceKobo,
          salesPriceKobo: products.salesPriceKobo,
        })
        .from(products)
        .where(eq(products.id, productId))
        .get();
      if (!current) throw new ProductRejectedError(MISSING_PRODUCT_ERROR);

      if (next.packageType !== current.packageType) {
        if (hasProductHistory(productId, tx)) {
          throw new ProductRejectedError("Check the product details.", {
            packageType: "This product has been bought or sold, so its package can't change.",
          });
        }
      }

      const changes: Record<string, unknown> = Object.fromEntries(
        (Object.keys(next) as (keyof typeof next)[])
          .filter((field) => next[field] !== current[field])
          .map((field) => [field, { from: current[field], to: next[field] }]),
      );

      if (Object.keys(changes).length > 0) {
        tx.update(products).set(next).where(eq(products.id, productId)).run();
      }

      if (newPictureData) {
        tx
          .insert(productPictures)
          .values({ productId, data: newPictureData })
          .onConflictDoUpdate({
            target: productPictures.productId,
            set: { data: newPictureData, updatedAt: new Date() },
          })
          .run();
        changes.picture = "replaced";
      }

      if (picture === "remove") {
        const removed = tx
          .delete(productPictures)
          .where(eq(productPictures.productId, productId))
          .returning({ id: productPictures.id })
          .all();
        if (removed.length > 0) changes.picture = "removed";
      }

      if (Object.keys(changes).length === 0) return;

      recordAudit(tx, {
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
      return { ok: false, error: "Check the product details.", fieldErrors: { feedCode: "That feed code is already assigned to another product." } };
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

  db.transaction((tx) => {
    const changed = tx
      .update(products)
      .set({ archivedAt: archive ? new Date() : null })
      .where(
        and(
          eq(products.id, productId),
          archive ? isNull(products.archivedAt) : isNotNull(products.archivedAt),
        ),
      )
      .returning({ id: products.id })
      .all();
    if (changed.length === 0) return;

    recordAudit(tx, {
      actorId: currentUser.id,
      action: archive ? AUDIT_ACTIONS.productArchived : AUDIT_ACTIONS.productRestored,
      entityType: "product",
      entityId: productId,
      changes: { archived: { from: !archive, to: archive } },
    });
  });

  revalidatePath("/products");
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
    const category = db.transaction((tx) => {
      const created = tx
        .insert(categories)
        .values({ name: parsed.data.name, createdById: currentUser.id })
        .returning({ id: categories.id, name: categories.name })
        .get();

      recordAudit(tx, {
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

"use server";

import { asc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { products, purchaseItems, purchases, suppliers } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import { nairaAmount, pastOrTodayDate, productLines } from "@/lib/validation";

const purchaseInput = z.object({
  idempotencyKey: z.uuid(),
  supplierId: z.number("Choose a supplier.").int().positive("Choose a supplier."),
  purchaseDate: pastOrTodayDate("purchase date"),
  items: productLines,
  total: nairaAmount("Enter the purchase total, like 250,000.00.").refine(
    (kobo) => kobo > 0,
    "The purchase total must be more than ₦0.",
  ),
  amountPaid: nairaAmount("Enter the amount paid, like 100,000.00. Use 0 if nothing was paid."),
});

const MAX_STOCK_QUANTITY = 2_147_483_647;

class PurchaseRejectedError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

export type CreatedPurchase = {
  purchaseId: number;
  reference: string;
  totalKobo: number;
  amountDueKobo: number;
};

async function findPurchaseByIdempotencyKey(idempotencyKey: string) {
  const [existing] = await db
    .select({
      purchaseId: purchases.id,
      totalKobo: purchases.totalKobo,
      amountDueKobo: purchases.amountDueKobo,
    })
    .from(purchases)
    .where(eq(purchases.idempotencyKey, idempotencyKey));
  return existing && { ...existing, reference: formatPurchaseReference(existing.purchaseId) };
}

export async function createPurchase(
  input: z.input<typeof purchaseInput>,
): Promise<ActionResult<CreatedPurchase>> {
  const currentUser = await getCurrentUser();
  const parsed = purchaseInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { idempotencyKey, supplierId, purchaseDate, items, total, amountPaid } = parsed.data;

  const alreadyRecorded = await findPurchaseByIdempotencyKey(idempotencyKey);
  if (alreadyRecorded) return { ok: true, data: alreadyRecorded };

  try {
    const createdPurchase = db.transaction((tx) => {
      const supplier = tx
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(eq(suppliers.id, supplierId))
        .get();
      if (!supplier) {
        throw new PurchaseRejectedError("That supplier no longer exists.", { supplierId: "Choose a supplier." });
      }

      const lockedProducts = tx
        .select({
          id: products.id,
          name: products.name,
          stockQuantity: products.stockQuantity,
          archivedAt: products.archivedAt,
        })
        .from(products)
        .where(inArray(products.id, items.map((item) => item.productId)))
        .orderBy(asc(products.id))
        .all();
      const productsById = new Map(lockedProducts.map((product) => [product.id, product]));

      items.forEach((item, index) => {
        const product = productsById.get(item.productId);
        if (!product) {
          throw new PurchaseRejectedError("One of the products no longer exists.", {
            [`items.${index}.productId`]: "Choose a product.",
          });
        }
        if (product.archivedAt) {
          throw new PurchaseRejectedError(`${product.name} has been archived. Restore it before buying more.`, {
            [`items.${index}.productId`]: "Choose another product.",
          });
        }
        if (product.stockQuantity + item.quantity > MAX_STOCK_QUANTITY) {
          throw new PurchaseRejectedError("That would take stock past the most the system can hold.", {
            [`items.${index}.quantity`]: "This quantity is too large.",
          });
        }
      });

      const purchase = tx
        .insert(purchases)
        .values({
          supplierId,
          purchaseDate,
          totalKobo: total,
          amountPaidKobo: amountPaid,
          amountDueKobo: Math.max(total - amountPaid, 0),
          supplierCreditKobo: Math.max(amountPaid - total, 0),
          idempotencyKey,
          createdById: currentUser.id,
        })
        .returning({ id: purchases.id })
        .get();

      tx
        .insert(purchaseItems)
        .values(items.map((item) => ({ purchaseId: purchase.id, ...item })))
        .run();

      for (const item of items) {
        tx
          .update(products)
          .set({ stockQuantity: sql`${products.stockQuantity} + ${item.quantity}` })
          .where(eq(products.id, item.productId))
          .run();
      }

      recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.purchaseCreated,
        entityType: "purchase",
        entityId: purchase.id,
        changes: {
          supplierId,
          purchaseDate,
          totalKobo: total,
          amountPaidKobo: amountPaid,
          amountDueKobo: Math.max(total - amountPaid, 0),
          supplierCreditKobo: Math.max(amountPaid - total, 0),
          items: items.map((item) => {
            const stockBefore = productsById.get(item.productId)?.stockQuantity ?? 0;
            return { ...item, stockBefore, stockAfter: stockBefore + item.quantity };
          }),
        },
      });

      return {
        purchaseId: purchase.id,
        reference: formatPurchaseReference(purchase.id),
        totalKobo: total,
        amountDueKobo: Math.max(total - amountPaid, 0),
      };
    });

    revalidatePath("/purchases");
    revalidatePath("/products");
    return { ok: true, data: createdPurchase };
  } catch (error) {
    if (error instanceof PurchaseRejectedError) {
      revalidatePath("/purchases");
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    if (isUniqueViolation(error, "purchases_idempotency_key_unique")) {
      const recordedByParallelRequest = await findPurchaseByIdempotencyKey(idempotencyKey);
      if (recordedByParallelRequest) return { ok: true, data: recordedByParallelRequest };
    }
    throw error;
  }
}

"use server";

import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { products, purchaseBalanceEntries, purchaseItems, purchases, suppliers } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { splitBalance } from "@/lib/balances";
import { ROLES } from "@/lib/permissions";
import { MAX_STOCK_QUANTITY } from "@/lib/products";
import { calculatePurchaseTotals, formatPurchaseReference } from "@/lib/purchases";
import { getCurrentUser } from "@/lib/session";
import {
  balanceReason,
  nairaAmount,
  pastOrTodayDate,
  paymentInput,
  purchaseLines,
  transportRate,
  type PaymentInput,
} from "@/lib/validation";

const purchaseInput = z.object({
  idempotencyKey: z.uuid(),
  supplierId: z.number("Choose a supplier.").int().positive("Choose a supplier."),
  purchaseDate: pastOrTodayDate("purchase date"),
  items: purchaseLines,
  transportRate,
  amountPaid: nairaAmount("Enter the amount paid, like 100,000.00. Use 0 if nothing was paid."),
});

const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can change what is owed on a purchase.";
const MISSING_PURCHASE_ERROR = "This purchase no longer exists, or it was voided.";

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
  creditKobo: number;
};

async function findPurchaseByIdempotencyKey(idempotencyKey: string) {
  const [existing] = await db
    .select({
      purchaseId: purchases.id,
      totalKobo: purchases.totalKobo,
      amountDueKobo: purchases.amountDueKobo,
      creditKobo: purchases.creditKobo,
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

  const {
    idempotencyKey,
    supplierId,
    purchaseDate,
    items: pricedItems,
    transportRate: transportRateKobo,
    amountPaid,
  } = parsed.data;
  const items = pricedItems.map(({ unitPrice, ...item }) => ({ ...item, unitPriceKobo: unitPrice }));
  const { productsKobo, transportKobo, totalKobo: total } = calculatePurchaseTotals({ transportRateKobo, lines: items });

  if (productsKobo === 0) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: { items: "At least one product must have a price above ₦0." },
    };
  }

  if (!Number.isSafeInteger(total)) {
    return { ok: false, error: "This purchase is too large to record in one go. Split it into smaller purchases." };
  }

  const balance = splitBalance(total, amountPaid);

  const alreadyRecorded = await findPurchaseByIdempotencyKey(idempotencyKey);
  if (alreadyRecorded) return { ok: true, data: alreadyRecorded };

  try {
    const createdPurchase = await db.transaction(async (tx) => {
      const [supplier] = await tx
        .select({ name: suppliers.name, archivedAt: suppliers.archivedAt })
        .from(suppliers)
        .where(eq(suppliers.id, supplierId))
        .for("share");
      if (!supplier) {
        throw new PurchaseRejectedError("That supplier no longer exists.", { supplierId: "Choose a supplier." });
      }
      if (supplier.archivedAt) {
        throw new PurchaseRejectedError(`${supplier.name} has been archived. Restore them before recording a purchase.`, {
          supplierId: "Choose another supplier.",
        });
      }

      const lockedProducts = await tx
        .select({
          id: products.id,
          name: products.name,
          stockQuantity: products.stockQuantity,
          archivedAt: products.archivedAt,
        })
        .from(products)
        .where(inArray(products.id, items.map((item) => item.productId)))
        .orderBy(asc(products.id))
        .for("update");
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

      const [purchase] = await tx
        .insert(purchases)
        .values({
          supplierId,
          purchaseDate,
          transportRateKobo,
          transportKobo,
          totalKobo: total,
          amountPaidKobo: amountPaid,
          ...balance,
          idempotencyKey,
          createdById: currentUser.id,
        })
        .returning({ id: purchases.id });

      await tx
        .insert(purchaseItems)
        .values(items.map((item) => ({ purchaseId: purchase.id, ...item })));

      for (const item of items) {
        await tx
          .update(products)
          .set({ stockQuantity: sql`${products.stockQuantity} + ${item.quantity}` })
          .where(eq(products.id, item.productId));
      }

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.purchaseCreated,
        entityType: "purchase",
        entityId: purchase.id,
        changes: {
          supplierId,
          purchaseDate,
          transportRateKobo,
          transportKobo,
          totalKobo: total,
          amountPaidKobo: amountPaid,
          ...balance,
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
        ...balance,
      };
    });

    refresh();
    return { ok: true, data: createdPurchase };
  } catch (error) {
    if (error instanceof PurchaseRejectedError) {
      refresh();
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    if (isUniqueViolation(error, "purchases_idempotency_key_unique")) {
      const recordedByParallelRequest = await findPurchaseByIdempotencyKey(idempotencyKey);
      if (recordedByParallelRequest) return { ok: true, data: recordedByParallelRequest };
    }
    throw error;
  }
}

export async function recordPurchasePayment(purchaseId: number, input: PaymentInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!Number.isSafeInteger(purchaseId) || purchaseId < 1) return { ok: false, error: MISSING_PURCHASE_ERROR };
  const parsed = paymentInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the amount.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const { idempotencyKey, expectedAmountDueKobo, amount } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          totalKobo: purchases.totalKobo,
          amountPaidKobo: purchases.amountPaidKobo,
          amountDueKobo: purchases.amountDueKobo,
          creditKobo: purchases.creditKobo,
        })
        .from(purchases)
        .where(and(eq(purchases.id, purchaseId), eq(purchases.status, "completed")))
        .for("update");
      if (!current) throw new PurchaseRejectedError(MISSING_PURCHASE_ERROR);

      const [recorded] = await tx
        .select({ purchaseId: purchaseBalanceEntries.purchaseId, amountKobo: purchaseBalanceEntries.amountKobo })
        .from(purchaseBalanceEntries)
        .where(eq(purchaseBalanceEntries.idempotencyKey, idempotencyKey));
      if (recorded) {
        if (recorded.purchaseId === purchaseId && recorded.amountKobo === amount) return;
        throw new PurchaseRejectedError("A different payment was already recorded from this form. Close it and start again.");
      }

      if (current.amountDueKobo === 0) {
        throw new PurchaseRejectedError("This payment was not recorded, because nothing is owed on this purchase any more.");
      }
      if (current.amountDueKobo !== expectedAmountDueKobo) {
        throw new PurchaseRejectedError("The amount due changed while this form was open. Close it to see the new amount, then record the payment again.");
      }

      const amountPaidKobo = current.amountPaidKobo + amount;
      if (!Number.isSafeInteger(amountPaidKobo)) {
        throw new PurchaseRejectedError("Check the amount.", { amount: "This amount is too large." });
      }
      const balance = splitBalance(current.totalKobo, amountPaidKobo);

      await tx.insert(purchaseBalanceEntries).values({
        purchaseId,
        kind: "payment",
        amountKobo: amount,
        idempotencyKey,
        createdById: currentUser.id,
      });
      await tx.update(purchases).set({ amountPaidKobo, ...balance }).where(eq(purchases.id, purchaseId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.purchasePaymentRecorded,
        entityType: "purchase",
        entityId: purchaseId,
        changes: {
          amountKobo: amount,
          amountPaidKobo: { from: current.amountPaidKobo, to: amountPaidKobo },
          amountDueKobo: { from: current.amountDueKobo, to: balance.amountDueKobo },
          creditKobo: { from: current.creditKobo, to: balance.creditKobo },
        },
      });
    });
  } catch (error) {
    if (error instanceof PurchaseRejectedError) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    throw error;
  }

  refresh();
  return { ok: true, data: null };
}

export async function clearPurchaseCredit(
  purchaseId: number,
  expectedCreditKobo: number,
  reason: string,
): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!Number.isSafeInteger(purchaseId) || purchaseId < 1) return { ok: false, error: MISSING_PURCHASE_ERROR };
  const parsedReason = balanceReason.safeParse(reason);
  if (!parsedReason.success) return { ok: false, error: parsedReason.error.issues[0].message };

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ creditKobo: purchases.creditKobo, creditClearedKobo: purchases.creditClearedKobo })
        .from(purchases)
        .where(and(eq(purchases.id, purchaseId), eq(purchases.status, "completed")))
        .for("update");
      if (!current) throw new PurchaseRejectedError(MISSING_PURCHASE_ERROR);
      if (current.creditKobo === 0 || current.creditKobo !== expectedCreditKobo) {
        throw new PurchaseRejectedError("The credit on this purchase has changed. Refresh the page and check it again.");
      }

      await tx.insert(purchaseBalanceEntries).values({
        purchaseId,
        kind: "credit_cleared",
        amountKobo: current.creditKobo,
        reason: parsedReason.data,
        createdById: currentUser.id,
      });
      await tx
        .update(purchases)
        .set({ creditKobo: 0, creditClearedKobo: current.creditClearedKobo + current.creditKobo })
        .where(eq(purchases.id, purchaseId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.purchaseCreditCleared,
        entityType: "purchase",
        entityId: purchaseId,
        changes: { amountKobo: current.creditKobo, reason: parsedReason.data },
      });
    });
  } catch (error) {
    if (error instanceof PurchaseRejectedError) return { ok: false, error: error.message };
    throw error;
  }

  refresh();
  return { ok: true, data: null };
}

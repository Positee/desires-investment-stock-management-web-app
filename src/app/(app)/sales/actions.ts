"use server";

import { asc, eq, inArray, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { customers, products, saleItems, sales } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { formatKobo, parsePercentToBasisPoints } from "@/lib/money";
import { calculateSaleTotals, formatSaleNumber } from "@/lib/sales";
import { getCurrentUser } from "@/lib/session";
import { nairaAmount, pastOrTodayDate, productLines, transportRate } from "@/lib/validation";

const saleInput = z.object({
  idempotencyKey: z.uuid(),
  customerId: z.number("Choose a customer.").int().positive("Choose a customer."),
  saleDate: pastOrTodayDate("sale date"),
  items: productLines,
  discountPercent: z.string().transform((value, context) => {
    if (!value.trim()) return 0;
    const basisPoints = parsePercentToBasisPoints(value);
    if (basisPoints === null) {
      context.addIssue({ code: "custom", message: "Enter a discount between 0 and 100%." });
      return z.NEVER;
    }
    return basisPoints;
  }),
  transportRate,
  amountPaid: nairaAmount("Enter the amount paid, like 25,000.00. Use 0 if nothing was paid."),
  expectedTotalKobo: z.number().int().nonnegative(),
});

class SaleRejectedError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

export type CreatedSale = { saleId: number; saleNumber: string; totalKobo: number; amountDueKobo: number };

async function findSaleByIdempotencyKey(idempotencyKey: string) {
  const [existing] = await db
    .select({ saleId: sales.id, totalKobo: sales.totalKobo, amountDueKobo: sales.amountDueKobo })
    .from(sales)
    .where(eq(sales.idempotencyKey, idempotencyKey));
  return existing && { ...existing, saleNumber: formatSaleNumber(existing.saleId) };
}

export async function createSale(
  input: z.input<typeof saleInput>,
): Promise<ActionResult<CreatedSale>> {
  const currentUser = await getCurrentUser();
  const parsed = saleInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const {
    idempotencyKey,
    customerId,
    saleDate,
    items,
    discountPercent,
    transportRate: transportRateKobo,
    amountPaid,
    expectedTotalKobo,
  } = parsed.data;

  const alreadyRecorded = await findSaleByIdempotencyKey(idempotencyKey);
  if (alreadyRecorded) return { ok: true, data: alreadyRecorded };

  try {
    const createdSale = await db.transaction(async (tx) => {
      const [customer] = await tx
        .select({ id: customers.id })
        .from(customers)
        .where(eq(customers.id, customerId));
      if (!customer) {
        throw new SaleRejectedError("That customer no longer exists.", { customerId: "Choose a customer." });
      }

      const productIds = items.map((item) => item.productId);
      const lockedProducts = await tx
        .select({
          id: products.id,
          name: products.name,
          packageType: products.packageType,
          salesPriceKobo: products.salesPriceKobo,
          purchasePriceKobo: products.purchasePriceKobo,
          stockQuantity: products.stockQuantity,
          archivedAt: products.archivedAt,
        })
        .from(products)
        .where(inArray(products.id, productIds))
        .orderBy(asc(products.id))
        .for("update");

      const productsById = new Map(lockedProducts.map((product) => [product.id, product]));
      const stockErrors: Record<string, string> = {};

      const lines = items.map((item, index) => {
        const product = productsById.get(item.productId);
        if (!product) {
          throw new SaleRejectedError("One of the products no longer exists.", {
            [`items.${index}.productId`]: "Choose a product.",
          });
        }
        if (product.archivedAt) {
          throw new SaleRejectedError(`${product.name} has been archived, so it can't be sold.`, {
            [`items.${index}.productId`]: "Choose another product.",
          });
        }
        if (product.stockQuantity < item.quantity) {
          stockErrors[`items.${index}.quantity`] =
            product.stockQuantity === 0
              ? `${product.name} is out of stock. Record a purchase first.`
              : `Only ${product.stockQuantity} ${product.name} left in stock.`;
        }
        return { ...item, product };
      });

      if (Object.keys(stockErrors).length > 0) {
        throw new SaleRejectedError("There isn't enough stock for this sale.", stockErrors);
      }

      const totals = calculateSaleTotals({
        lines: lines.map(({ product, quantity }) => ({ unitPriceKobo: product.salesPriceKobo, quantity })),
        discountBasisPoints: discountPercent,
        transportRateKobo,
        amountPaidKobo: amountPaid,
      });

      if (!Number.isSafeInteger(totals.subtotalKobo) || !Number.isSafeInteger(totals.totalKobo)) {
        throw new SaleRejectedError("This sale is too large to record in one go. Split it into smaller sales.");
      }

      if (totals.totalKobo !== expectedTotalKobo) {
        throw new SaleRejectedError(
          `A price changed while this form was open. The total is now ${formatKobo(totals.totalKobo)}. Check it, then generate the sale again.`,
        );
      }

      if (amountPaid > totals.totalKobo) {
        throw new SaleRejectedError("The amount paid is more than the sale total.", {
          amountPaid: "Amount paid can't be more than the total.",
        });
      }

      const [sale] = await tx
        .insert(sales)
        .values({
          customerId,
          saleDate,
          subtotalKobo: totals.subtotalKobo,
          discountBasisPoints: discountPercent,
          discountKobo: totals.discountKobo,
          transportRateKobo,
          transportKobo: totals.transportKobo,
          totalKobo: totals.totalKobo,
          amountPaidKobo: amountPaid,
          amountDueKobo: totals.amountDueKobo,
          idempotencyKey,
          createdById: currentUser.id,
        })
        .returning({ id: sales.id });

      await tx.insert(saleItems).values(
        lines.map(({ product, quantity }) => ({
          saleId: sale.id,
          productId: product.id,
          quantity,
          unitPriceKobo: product.salesPriceKobo,
          unitCostKobo: product.purchasePriceKobo,
          lineTotalKobo: product.salesPriceKobo * quantity,
        })),
      );

      for (const { product, quantity } of lines) {
        await tx
          .update(products)
          .set({ stockQuantity: sql`${products.stockQuantity} - ${quantity}` })
          .where(eq(products.id, product.id));
      }

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.saleCreated,
        entityType: "sale",
        entityId: sale.id,
        changes: {
          customerId,
          saleDate,
          discountBasisPoints: discountPercent,
          transportRateKobo,
          amountPaidKobo: amountPaid,
          ...totals,
          items: lines.map(({ product, quantity }) => ({
            productId: product.id,
            quantity,
            unitPriceKobo: product.salesPriceKobo,
            stockBefore: product.stockQuantity,
            stockAfter: product.stockQuantity - quantity,
          })),
        },
      });

      return {
        saleId: sale.id,
        saleNumber: formatSaleNumber(sale.id),
        totalKobo: totals.totalKobo,
        amountDueKobo: totals.amountDueKobo,
      };
    });

    refresh();
    return { ok: true, data: createdSale };
  } catch (error) {
    if (error instanceof SaleRejectedError) {
      refresh();
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    if (isUniqueViolation(error, "sales_idempotency_key_unique")) {
      const recordedByParallelRequest = await findSaleByIdempotencyKey(idempotencyKey);
      if (recordedByParallelRequest) return { ok: true, data: recordedByParallelRequest };
    }
    throw error;
  }
}

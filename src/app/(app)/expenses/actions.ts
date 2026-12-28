"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import {
  EXPENSE_DESCRIPTION_MAX_LENGTH,
  EXPENSE_RECIPIENT_MAX_LENGTH,
  EXPENSE_TYPES,
  expenseTotalKobo,
  parseExpenseQuantity,
} from "@/lib/expenses";
import { parseNairaToKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { optionalText, pastOrTodayDate } from "@/lib/validation";

const MAX_AMOUNT_KOBO = 100_000_000_000;

const expenseInput = z.object({
  expenseDate: pastOrTodayDate("expense date"),
  recipient: z
    .string()
    .trim()
    .min(1, "Enter who was paid.")
    .max(EXPENSE_RECIPIENT_MAX_LENGTH, `Keep the name under ${EXPENSE_RECIPIENT_MAX_LENGTH} characters.`),
  expenseType: z.enum(EXPENSE_TYPES, "Choose the type of expense."),
  description: optionalText(EXPENSE_DESCRIPTION_MAX_LENGTH, "description"),
  quantity: z.string().transform((value, context) => {
    const quantity = parseExpenseQuantity(value);
    if (quantity === null) {
      context.addIssue({ code: "custom", message: "Enter a quantity greater than 0, such as 20 or 2.5." });
      return z.NEVER;
    }
    return quantity;
  }),
  rate: z.string().transform((value, context) => {
    const kobo = parseNairaToKobo(value);
    if (kobo === null || kobo > MAX_AMOUNT_KOBO) {
      context.addIssue({ code: "custom", message: "Enter a valid rate, like 1,250.00." });
      return z.NEVER;
    }
    return kobo;
  }),
  total: z
    .string()
    .optional()
    .transform((value, context) => {
      if (!value?.trim()) return null;
      const kobo = parseNairaToKobo(value);
      if (kobo === null || kobo > MAX_AMOUNT_KOBO) {
        context.addIssue({ code: "custom", message: "Enter a valid total, like 25,000.00." });
        return z.NEVER;
      }
      return kobo;
    }),
});

export type ExpenseInput = z.input<typeof expenseInput>;

export async function createExpense(input: ExpenseInput): Promise<ActionResult<{ id: number }>> {
  const currentUser = await getCurrentUser();
  const parsed = expenseInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the expense details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { rate, total, quantity, ...details } = parsed.data;
  const totalKobo = total ?? expenseTotalKobo(quantity, rate);
  if (totalKobo <= 0 || totalKobo > MAX_AMOUNT_KOBO) {
    return {
      ok: false,
      error: "Check the expense details.",
      fieldErrors: { total: "The total must be more than ₦0.00." },
    };
  }

  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(expenses)
      .values({ ...details, quantity, rateKobo: rate, totalKobo, createdById: currentUser.id })
      .returning({ id: expenses.id });

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.expenseCreated,
      entityType: "expense",
      entityId: row.id,
      changes: { ...details, quantity, rateKobo: rate, totalKobo },
    });
    return row;
  });

  revalidatePath("/expenses");
  revalidatePath("/reports/expenses");
  return { ok: true, data: created };
}

export async function deleteExpense(id: number): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) {
    return { ok: false, error: "Only a super admin can delete expenses." };
  }
  if (!Number.isSafeInteger(id) || id < 1) {
    return { ok: false, error: "This expense no longer exists." };
  }

  const deleted = await db.transaction(async (tx) => {
    const [expense] = await tx.delete(expenses).where(eq(expenses.id, id)).returning();
    if (!expense) return false;
    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.expenseDeleted,
      entityType: "expense",
      entityId: id,
      changes: {
        expenseDate: expense.expenseDate,
        recipient: expense.recipient,
        expenseType: expense.expenseType,
        description: expense.description,
        quantity: expense.quantity,
        rateKobo: expense.rateKobo,
        totalKobo: expense.totalKobo,
      },
    });
    return true;
  });

  if (!deleted) return { ok: false, error: "This expense no longer exists." };
  revalidatePath("/expenses");
  revalidatePath("/reports/expenses");
  return { ok: true, data: null };
}

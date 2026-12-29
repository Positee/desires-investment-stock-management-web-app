"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import {
  calculateExpenseTotal,
  EXPENSE_DESCRIPTION_MAX_LENGTH,
  EXPENSE_RECIPIENT_MAX_LENGTH,
  EXPENSE_TYPES,
  listExpenseTypes,
  parseExpenseQuantity,
} from "@/lib/expenses";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { balanceReason, nairaAmount, optionalText, pastOrTodayDate } from "@/lib/validation";

const RATE_PROBLEM = "Enter the price for one, like 1,250.00.";
const CHECK_DETAILS_ERROR = "Check the expense details.";
const VOIDED_OR_MISSING_ERROR = "This expense was already voided or no longer exists. Refresh the page.";

const expenseInput = z.object({
  idempotencyKey: z.uuid(),
  expenseDate: pastOrTodayDate("expense date"),
  expenseType: z.string().pipe(z.enum(EXPENSE_TYPES, "Choose the type of expense.")),
  recipient: z
    .string()
    .trim()
    .min(1, "Enter who was paid.")
    .max(EXPENSE_RECIPIENT_MAX_LENGTH, `Keep the name under ${EXPENSE_RECIPIENT_MAX_LENGTH} characters.`),
  description: optionalText(EXPENSE_DESCRIPTION_MAX_LENGTH, "description"),
  quantity: z.string().transform((value, context) => {
    const quantity = parseExpenseQuantity(value);
    if (quantity === null) {
      context.addIssue({ code: "custom", message: "Enter a quantity above 0, like 20 or 2.5." });
      return z.NEVER;
    }
    return quantity;
  }),
  rate: nairaAmount(RATE_PROBLEM).refine((kobo) => kobo > 0, RATE_PROBLEM),
});

export type ExpenseInput = z.input<typeof expenseInput>;

export async function createExpense(input: ExpenseInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  const parsed = expenseInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: CHECK_DETAILS_ERROR, fieldErrors: toFieldErrors(parsed.error) };
  }

  const { idempotencyKey, rate: rateKobo, ...details } = parsed.data;
  if (!listExpenseTypes(currentUser.role === ROLES.superAdmin).includes(details.expenseType)) {
    return {
      ok: false,
      error: CHECK_DETAILS_ERROR,
      fieldErrors: { expenseType: "Only a super admin can record salary and loan payments." },
    };
  }

  const totalKobo = calculateExpenseTotal(details.quantity, rateKobo);
  if (totalKobo === 0 || !Number.isSafeInteger(totalKobo)) {
    return {
      ok: false,
      error: CHECK_DETAILS_ERROR,
      fieldErrors: { rate: totalKobo === 0 ? "The total must be more than ₦0." : "The total is too large." },
    };
  }

  const changes = { ...details, rateKobo, totalKobo };
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(expenses)
      .values({ ...changes, idempotencyKey, createdById: currentUser.id })
      .onConflictDoNothing({ target: expenses.idempotencyKey })
      .returning({ id: expenses.id });
    if (!created) return;

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.expenseCreated,
      entityType: "expense",
      entityId: created.id,
      changes,
    });
  });
  return { ok: true, data: null };
}

export async function voidExpense(expenseId: number, reason: string): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: "Only a super admin can void an expense." };
  if (!Number.isSafeInteger(expenseId) || expenseId < 1) return { ok: false, error: VOIDED_OR_MISSING_ERROR };
  const parsedReason = balanceReason.safeParse(reason);
  if (!parsedReason.success) return { ok: false, error: parsedReason.error.issues[0].message };

  const isVoided = await db.transaction(async (tx) => {
    const [voided] = await tx
      .update(expenses)
      .set({ voidedAt: new Date(), voidedById: currentUser.id, voidReason: parsedReason.data })
      .where(and(eq(expenses.id, expenseId), isNull(expenses.voidedAt)))
      .returning({ recipient: expenses.recipient, totalKobo: expenses.totalKobo });
    if (!voided) return false;

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.expenseVoided,
      entityType: "expense",
      entityId: expenseId,
      changes: { ...voided, reason: parsedReason.data },
    });
    return true;
  });
  if (!isVoided) return { ok: false, error: VOIDED_OR_MISSING_ERROR };

  refresh();
  return { ok: true, data: null };
}

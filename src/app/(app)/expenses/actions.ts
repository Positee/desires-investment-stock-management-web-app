"use server";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { expenses, staffRecords } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import {
  calculateExpenseTotal,
  EXPENSE_DESCRIPTION_MAX_LENGTH,
  EXPENSE_RECIPIENT_MAX_LENGTH,
  EXPENSE_TYPES,
  listExpenseTypes,
  MAX_EXPENSE_LINES,
  NOT_STAFF,
  parseExpenseQuantity,
} from "@/lib/expenses";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { balanceReason, nairaAmount, optionalText, pastOrTodayDate } from "@/lib/validation";

const RATE_PROBLEM = "Enter the price for one, like 1,250.00.";
const CHECK_DETAILS_ERROR = "Check the highlighted fields.";
const VOIDED_OR_MISSING_ERROR = "This expense was already voided or no longer exists. Refresh the page.";

const expenseLine = z
  .object({
    idempotencyKey: z.uuid(),
    expenseType: z.string().pipe(z.enum(EXPENSE_TYPES, "Choose the type.")),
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
    borrower: z.string(),
  })
  .transform(({ borrower, rate: rateKobo, ...line }, context) => {
    const totalKobo = calculateExpenseTotal(line.quantity, rateKobo);
    if (totalKobo === 0 || !Number.isSafeInteger(totalKobo)) {
      context.addIssue({
        code: "custom",
        path: ["rate"],
        message: totalKobo === 0 ? "The total must be more than ₦0." : "The total is too large.",
      });
      return z.NEVER;
    }
    if (line.expenseType !== "loan" || borrower === NOT_STAFF) return { ...line, rateKobo, totalKobo, staffId: null };

    const staffId = Number(borrower);
    if (!Number.isSafeInteger(staffId) || staffId < 1) {
      context.addIssue({ code: "custom", path: ["borrower"], message: "Choose who took the loan." });
      return z.NEVER;
    }
    return { ...line, rateKobo, totalKobo, staffId };
  });

const expensesInput = z
  .object({
    expenseDate: pastOrTodayDate("expense date"),
    recipient: optionalText(EXPENSE_RECIPIENT_MAX_LENGTH, "name"),
    lines: z
      .array(expenseLine)
      .min(1, "Add at least one expense.")
      .max(MAX_EXPENSE_LINES)
      .refine((lines) => new Set(lines.map(({ idempotencyKey }) => idempotencyKey)).size === lines.length),
  })
  .superRefine(({ recipient, lines }, context) => {
    const needsName = lines.some(
      ({ expenseType, staffId }) => expenseType === "salary" || (expenseType === "loan" && !staffId),
    );
    if (!recipient && needsName) {
      context.addIssue({ code: "custom", path: ["recipient"], message: "Enter who the salary or loan was paid to." });
    }
    lines.forEach((line, index) => {
      if (recipient || line.description || line.staffId) return;
      context.addIssue({
        code: "custom",
        path: ["lines", index, "description"],
        message: "Enter what this was for, or who was paid.",
      });
    });
  });

export type ExpensesInput = z.input<typeof expensesInput>;

class ExpenseRejectedError extends Error {}

export async function createExpenses(input: ExpensesInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  const parsed = expensesInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: CHECK_DETAILS_ERROR, fieldErrors: toFieldErrors(parsed.error) };
  }

  const { expenseDate, recipient, lines } = parsed.data;
  const allowedTypes = listExpenseTypes(currentUser.role === ROLES.superAdmin);
  const refusedLine = lines.findIndex((line) => !allowedTypes.includes(line.expenseType));
  if (refusedLine !== -1) {
    return {
      ok: false,
      error: CHECK_DETAILS_ERROR,
      fieldErrors: { [`lines.${refusedLine}.expenseType`]: "Only a super admin can record salary and loan payments." },
    };
  }

  const borrowerIds = lines.flatMap(({ staffId }) => staffId ?? []);

  try {
    await db.transaction(async (tx) => {
      const borrowers =
        borrowerIds.length > 0
          ? await tx
              .select({ id: staffRecords.id, name: staffRecords.name, loanKobo: staffRecords.loanKobo })
              .from(staffRecords)
              .where(inArray(staffRecords.id, borrowerIds))
              .orderBy(asc(staffRecords.id))
              .for("update")
          : [];
      const borrowersById = new Map(borrowers.map((borrower) => [borrower.id, borrower]));
      if (borrowerIds.some((id) => !borrowersById.has(id))) {
        throw new ExpenseRejectedError("One of the staff records no longer exists. Refresh the page.");
      }

      const rows = lines.map((line) => ({
        ...line,
        expenseDate,
        recipient: line.staffId ? borrowersById.get(line.staffId)!.name : recipient,
        createdById: currentUser.id,
      }));
      const created = await tx
        .insert(expenses)
        .values(rows)
        .onConflictDoNothing({ target: expenses.idempotencyKey })
        .returning({ id: expenses.id, idempotencyKey: expenses.idempotencyKey });
      const createdIds = new Map(created.map(({ id, idempotencyKey }) => [idempotencyKey, id]));

      const lentKobo = new Map<number, number>();
      for (const { idempotencyKey, createdById, ...changes } of rows) {
        const expenseId = createdIds.get(idempotencyKey);
        if (!expenseId) continue;
        if (changes.staffId) {
          lentKobo.set(changes.staffId, (lentKobo.get(changes.staffId) ?? 0) + changes.totalKobo);
        }
        await recordAudit(tx, {
          actorId: createdById,
          action: AUDIT_ACTIONS.expenseCreated,
          entityType: "expense",
          entityId: expenseId,
          changes,
        });
      }

      for (const { id, loanKobo } of borrowers) {
        const addedKobo = lentKobo.get(id);
        if (!addedKobo) continue;
        const nextLoanKobo = loanKobo + addedKobo;
        if (!Number.isSafeInteger(nextLoanKobo)) throw new ExpenseRejectedError("This loan is too large.");
        await tx.update(staffRecords).set({ loanKobo: nextLoanKobo }).where(eq(staffRecords.id, id));
        await recordAudit(tx, {
          actorId: currentUser.id,
          action: AUDIT_ACTIONS.staffUpdated,
          entityType: "staff",
          entityId: id,
          changes: { loanKobo: { from: loanKobo, to: nextLoanKobo } },
        });
      }
    });
  } catch (error) {
    if (error instanceof ExpenseRejectedError) return { ok: false, error: error.message };
    throw error;
  }
  return { ok: true, data: null };
}

export async function voidExpense(expenseId: number, reason: string): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: "Only a super admin can void an expense." };
  if (!Number.isSafeInteger(expenseId) || expenseId < 1) return { ok: false, error: VOIDED_OR_MISSING_ERROR };
  const parsedReason = balanceReason.safeParse(reason);
  if (!parsedReason.success) return { ok: false, error: parsedReason.error.issues[0].message };

  try {
    await db.transaction(async (tx) => {
      const [voided] = await tx
        .update(expenses)
        .set({ voidedAt: new Date(), voidedById: currentUser.id, voidReason: parsedReason.data })
        .where(and(eq(expenses.id, expenseId), isNull(expenses.voidedAt)))
        .returning({
          recipient: expenses.recipient,
          description: expenses.description,
          totalKobo: expenses.totalKobo,
          staffId: expenses.staffId,
        });
      if (!voided) throw new ExpenseRejectedError(VOIDED_OR_MISSING_ERROR);
      const { staffId, ...details } = voided;

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.expenseVoided,
        entityType: "expense",
        entityId: expenseId,
        changes: { ...details, reason: parsedReason.data },
      });
      if (!staffId) return;

      const [borrower] = await tx
        .select({ name: staffRecords.name, loanKobo: staffRecords.loanKobo })
        .from(staffRecords)
        .where(eq(staffRecords.id, staffId))
        .for("update");
      if (borrower.loanKobo < voided.totalKobo) {
        throw new ExpenseRejectedError(
          `${borrower.name} owes ${formatKobo(borrower.loanKobo)}, which is less than this loan, so it can't be taken off. Correct the loan on their staff record first.`,
        );
      }
      await tx
        .update(staffRecords)
        .set({ loanKobo: borrower.loanKobo - voided.totalKobo })
        .where(eq(staffRecords.id, staffId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.staffUpdated,
        entityType: "staff",
        entityId: staffId,
        changes: { loanKobo: { from: borrower.loanKobo, to: borrower.loanKobo - voided.totalKobo } },
      });
    });
  } catch (error) {
    if (error instanceof ExpenseRejectedError) return { ok: false, error: error.message };
    throw error;
  }

  refresh();
  return { ok: true, data: null };
}

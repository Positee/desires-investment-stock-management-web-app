"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { staffRecords, user } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { staffInput, type StaffInput } from "./staff-input";

const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can manage staff records.";
const MISSING_STAFF_ERROR = "This staff record no longer exists.";

export async function saveStaffRecord(
  staffId: number | null,
  input: StaffInput,
  expectedLoanKobo: number,
): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (staffId !== null && (!Number.isSafeInteger(staffId) || staffId < 1)) {
    return { ok: false, error: MISSING_STAFF_ERROR };
  }

  const parsed = staffInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the staff details.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const { salary, loan, ...details } = parsed.data;
  const next = { ...details, salaryKobo: salary, loanKobo: loan };

  return db.transaction(async (tx) => {
    if (staffId === null) {
      const [created] = await tx
        .insert(staffRecords)
        .values({ ...next, createdById: currentUser.id })
        .returning({ id: staffRecords.id });
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.staffCreated,
        entityType: "staff",
        entityId: created.id,
        changes: next,
      });
      return { ok: true, data: null };
    }

    const [current] = await tx.select().from(staffRecords).where(eq(staffRecords.id, staffId)).for("update");
    if (!current) return { ok: false, error: MISSING_STAFF_ERROR };
    if (current.loanKobo !== expectedLoanKobo) {
      return {
        ok: false,
        error: `The loan changed to ${formatKobo(current.loanKobo)} while this was open. Refresh the page and make your changes again.`,
      };
    }

    const changes = Object.fromEntries(
      (Object.keys(next) as (keyof typeof next)[])
        .filter((field) => next[field] !== current[field])
        .map((field) => [field, { from: current[field], to: next[field] }]),
    );
    if (Object.keys(changes).length === 0) return { ok: true, data: null };

    await tx.update(staffRecords).set(next).where(eq(staffRecords.id, staffId));
    if (current.userId && (changes.name || changes.phone)) {
      await tx.update(user).set({ name: next.name, phone: next.phone }).where(eq(user.id, current.userId));
    }
    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.staffUpdated,
      entityType: "staff",
      entityId: staffId,
      changes,
    });
    return { ok: true, data: null };
  });
}

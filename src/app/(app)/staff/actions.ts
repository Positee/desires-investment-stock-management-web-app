"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { staffRecords } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { STAFF_ADDRESS_MAX_LENGTH, STAFF_NAME_MAX_LENGTH, STAFF_QUALIFICATION_MAX_LENGTH } from "@/lib/staff";
import { nairaAmount, optionalPastDate, optionalPhone, optionalText, requiredPhone } from "@/lib/validation";

const staffInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the staff member's name.")
    .max(STAFF_NAME_MAX_LENGTH, `Keep the name under ${STAFF_NAME_MAX_LENGTH} characters.`),
  phone: requiredPhone("Enter the staff member's phone number."),
  secondPhone: optionalPhone,
  address: z
    .string()
    .trim()
    .min(1, "Enter the staff member's address.")
    .max(STAFF_ADDRESS_MAX_LENGTH, `Keep the address under ${STAFF_ADDRESS_MAX_LENGTH} characters.`),
  qualification: optionalText(STAFF_QUALIFICATION_MAX_LENGTH, "qualification"),
  dateOfBirth: optionalPastDate("date of birth"),
  guarantorName: optionalText(STAFF_NAME_MAX_LENGTH, "guarantor's name"),
  guarantorAddress: optionalText(STAFF_ADDRESS_MAX_LENGTH, "guarantor's address"),
  guarantorPhone: optionalPhone,
  salary: nairaAmount("Enter a salary like 150,000.00."),
});

export type StaffInput = z.input<typeof staffInput>;

const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can manage staff records.";
const MISSING_STAFF_ERROR = "This staff record no longer exists.";

export async function saveStaffRecord(staffId: number | null, input: StaffInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (staffId !== null && (!Number.isSafeInteger(staffId) || staffId < 1)) {
    return { ok: false, error: MISSING_STAFF_ERROR };
  }

  const parsed = staffInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the staff details.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const { salary, ...details } = parsed.data;
  const next = { ...details, salaryKobo: salary };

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

    const changes = Object.fromEntries(
      (Object.keys(next) as (keyof typeof next)[])
        .filter((field) => next[field] !== current[field])
        .map((field) => [field, { from: current[field], to: next[field] }]),
    );
    if (Object.keys(changes).length === 0) return { ok: true, data: null };

    await tx.update(staffRecords).set(next).where(eq(staffRecords.id, staffId));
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

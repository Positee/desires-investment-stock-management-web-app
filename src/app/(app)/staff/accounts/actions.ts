"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { account, session, staffRecords, user } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { auth, USERNAME_PATTERN } from "@/lib/auth";
import { EMAIL_MAX_LENGTH } from "@/lib/customers";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { staffInput } from "../staff-input";

const credentials = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(30, "Username must be at most 30 characters.")
    .regex(USERNAME_PATTERN, "Use only letters, numbers, underscores, dots and hyphens."),
  email: z.string().trim().max(EMAIL_MAX_LENGTH).pipe(z.email("Enter an email like name@example.com.")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

const accountInput = z.discriminatedUnion("staff", [
  credentials.extend({
    staff: z.literal("new"),
    ...staffInput.pick({ name: true, phone: true, address: true, salary: true }).shape,
  }),
  credentials.extend({ staff: z.literal("existing"), staffId: z.number().int().positive() }),
]);

const accountStatusInput = z.object({ accountId: z.string().min(1), disable: z.boolean() });

const CREDENTIAL_PROVIDER_ID = "credential";
const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can manage user accounts.";
const MISSING_ACCOUNT_ERROR = "This account no longer exists.";
const UNAVAILABLE_STAFF_ERROR = "This staff member already has an account or no longer exists.";
const DUPLICATE_USERNAME_ERROR = "Another account already uses this username.";
const DUPLICATE_EMAIL_ERROR = "Another account already uses this email.";

export async function createStaffAccount(
  input: z.input<typeof accountInput>,
): Promise<ActionResult<{ username: string }>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };

  const parsed = accountInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the account details.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const details = parsed.data;
  const { username, email, password } = details;
  const passwordHash = await (await auth.$context).password.hash(password);
  const accountId = crypto.randomUUID();

  try {
    const result = await db.transaction(async (tx): Promise<ActionResult<{ username: string }>> => {
      const [existingRecord] =
        details.staff === "existing"
          ? await tx.select().from(staffRecords).where(eq(staffRecords.id, details.staffId)).for("update")
          : [];
      if (details.staff === "existing" && (!existingRecord || existingRecord.userId)) {
        return { ok: false, error: "Check the account details.", fieldErrors: { staffId: UNAVAILABLE_STAFF_ERROR } };
      }
      const { name, phone } = details.staff === "new" ? details : existingRecord;

      await tx.insert(user).values({
        id: accountId,
        name,
        email: email.toLowerCase(),
        phone,
        username: username.toLowerCase(),
        displayUsername: username,
        role: ROLES.staff,
      });
      await tx.insert(account).values({
        id: crypto.randomUUID(),
        accountId,
        providerId: CREDENTIAL_PROVIDER_ID,
        userId: accountId,
        password: passwordHash,
      });
      let staffId: number;
      if (details.staff === "new") {
        const record = {
          name,
          phone,
          secondPhone: null,
          address: details.address,
          qualification: null,
          dateOfBirth: null,
          guarantorName: null,
          guarantorAddress: null,
          guarantorPhone: null,
          salaryKobo: details.salary,
        };
        const [created] = await tx
          .insert(staffRecords)
          .values({ ...record, userId: accountId, createdById: currentUser.id })
          .returning({ id: staffRecords.id });
        staffId = created.id;
        await recordAudit(tx, {
          actorId: currentUser.id,
          action: AUDIT_ACTIONS.staffCreated,
          entityType: "staff",
          entityId: staffId,
          changes: record,
        });
      } else {
        staffId = details.staffId;
        await tx.update(staffRecords).set({ userId: accountId }).where(eq(staffRecords.id, staffId));
      }
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.accountCreated,
        entityType: "account",
        entityId: accountId,
        changes: { name, username, staffId },
      });
      return { ok: true, data: { username } };
    });
    refresh();
    return result;
  } catch (error) {
    if (isUniqueViolation(error, "user_username_unique")) {
      return { ok: false, error: "Check the account details.", fieldErrors: { username: DUPLICATE_USERNAME_ERROR } };
    }
    if (isUniqueViolation(error, "user_email_unique")) {
      return { ok: false, error: "Check the account details.", fieldErrors: { email: DUPLICATE_EMAIL_ERROR } };
    }
    throw error;
  }
}

export async function setAccountDisabled(input: z.input<typeof accountStatusInput>): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };

  const parsed = accountStatusInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: MISSING_ACCOUNT_ERROR };
  const { accountId, disable } = parsed.data;

  const result = await db.transaction(async (tx): Promise<ActionResult<null>> => {
    const [target] = await tx
      .select({ name: user.name, username: user.username, email: user.email, role: user.role, banned: user.banned })
      .from(user)
      .where(eq(user.id, accountId))
      .for("update");
    if (!target) return { ok: false, error: MISSING_ACCOUNT_ERROR };
    if (target.role !== ROLES.staff) return { ok: false, error: "Only staff accounts can be disabled here." };
    if (Boolean(target.banned) === disable) return { ok: true, data: null };

    await tx
      .update(user)
      .set({ banned: disable, banReason: disable ? "Disabled by a super admin" : null, banExpires: null })
      .where(eq(user.id, accountId));
    if (disable) await tx.delete(session).where(eq(session.userId, accountId));
    await recordAudit(tx, {
      actorId: currentUser.id,
      action: disable ? AUDIT_ACTIONS.accountDisabled : AUDIT_ACTIONS.accountEnabled,
      entityType: "account",
      entityId: accountId,
      changes: { name: target.name, username: target.username ?? target.email },
    });
    return { ok: true, data: null };
  });

  refresh();
  return result;
}

"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { isUniqueViolation } from "@/db/errors";
import { account, session, user } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { auth, USERNAME_PATTERN } from "@/lib/auth";
import { EMAIL_MAX_LENGTH } from "@/lib/customers";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { STAFF_NAME_MAX_LENGTH } from "@/lib/staff";
import { requiredPhone } from "@/lib/validation";

const accountInput = z.object({
  name: z.string().trim().min(1, "Enter the person's name.").max(STAFF_NAME_MAX_LENGTH),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(30, "Username must be at most 30 characters.")
    .regex(USERNAME_PATTERN, "Use only letters, numbers, underscores, dots and hyphens."),
  phone: requiredPhone("Enter the person's phone number."),
  email: z.string().trim().max(EMAIL_MAX_LENGTH).pipe(z.email("Enter an email like name@example.com.")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

const CREDENTIAL_PROVIDER_ID = "credential";
const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can manage user accounts.";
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
  const { name, username, phone, email, password } = parsed.data;
  const passwordHash = await (await auth.$context).password.hash(password);
  const accountId = crypto.randomUUID();

  try {
    await db.transaction(async (tx) => {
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
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.accountCreated,
        entityType: "account",
        entityId: accountId,
        changes: { name, username },
      });
    });
  } catch (error) {
    if (isUniqueViolation(error, "user_username_unique")) {
      return { ok: false, error: "Check the account details.", fieldErrors: { username: DUPLICATE_USERNAME_ERROR } };
    }
    if (isUniqueViolation(error, "user_email_unique")) {
      return { ok: false, error: "Check the account details.", fieldErrors: { email: DUPLICATE_EMAIL_ERROR } };
    }
    throw error;
  }

  refresh();
  return { ok: true, data: { username } };
}

export async function setAccountDisabled(accountId: string, disable: boolean): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };

  const result = await db.transaction(async (tx): Promise<ActionResult<null>> => {
    const [target] = await tx
      .select({ name: user.name, username: user.username, email: user.email, role: user.role, banned: user.banned })
      .from(user)
      .where(eq(user.id, String(accountId)))
      .for("update");
    if (!target) return { ok: false, error: "This account no longer exists." };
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

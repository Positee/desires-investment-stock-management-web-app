"use server";

import { isAPIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { user } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { auth, USERNAME_PATTERN } from "@/lib/auth";
import { EMAIL_MAX_LENGTH } from "@/lib/customers";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { STAFF_NAME_MAX_LENGTH } from "@/lib/staff";

const accountInput = z.object({
  name: z.string().trim().min(1, "Enter the person's name.").max(STAFF_NAME_MAX_LENGTH),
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

const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can manage user accounts.";
const DUPLICATE_ACCOUNT_ERRORS: Record<string, Record<string, string>> = {
  USERNAME_IS_ALREADY_TAKEN: { username: "Another account already uses this username." },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { email: "Another account already uses this email." },
};

export async function createStaffAccount(
  input: z.input<typeof accountInput>,
): Promise<ActionResult<{ username: string }>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };

  const parsed = accountInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the account details.", fieldErrors: toFieldErrors(parsed.error) };
  }
  const { name, username, email, password } = parsed.data;

  let accountId: string;
  try {
    const created = await auth.api.createUser({
      headers: await headers(),
      body: { name, email, password, role: ROLES.staff, data: { username, displayUsername: username } },
    });
    accountId = created.user.id;
  } catch (error) {
    const fieldErrors = isAPIError(error) && DUPLICATE_ACCOUNT_ERRORS[String(error.body?.code)];
    if (!fieldErrors) throw error;
    return { ok: false, error: "Check the account details.", fieldErrors };
  }

  await db.transaction((tx) =>
    recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.accountCreated,
      entityType: "account",
      entityId: accountId,
      changes: { name, username },
    }),
  );

  refresh();
  return { ok: true, data: { username } };
}

export async function setAccountDisabled(accountId: string, disable: boolean): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };

  const [account] = await db
    .select({ name: user.name, username: user.username, email: user.email, role: user.role, banned: user.banned })
    .from(user)
    .where(eq(user.id, String(accountId)));
  if (!account) return { ok: false, error: "This account no longer exists." };
  if (account.role !== ROLES.staff) return { ok: false, error: "Only staff accounts can be disabled here." };
  if (Boolean(account.banned) === disable) {
    refresh();
    return { ok: true, data: null };
  }

  if (disable) {
    await auth.api.banUser({ headers: await headers(), body: { userId: accountId, banReason: "Disabled by a super admin" } });
  } else {
    await auth.api.unbanUser({ headers: await headers(), body: { userId: accountId } });
  }

  await db.transaction((tx) =>
    recordAudit(tx, {
      actorId: currentUser.id,
      action: disable ? AUDIT_ACTIONS.accountDisabled : AUDIT_ACTIONS.accountEnabled,
      entityType: "account",
      entityId: accountId,
      changes: { name: account.name, username: account.username ?? account.email },
    }),
  );

  refresh();
  return { ok: true, data: null };
}

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../src/db";
import { account, session, user } from "../src/db/schema";
import { auth } from "../src/lib/auth";
import { ask, closePrompt } from "./prompt";

const newPassword = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be at most 128 characters.");

async function resetPassword() {
  const username = (await ask("Username: ")).trim().toLowerCase();
  const [target] = await db
    .select({ id: user.id, name: user.name, role: user.role })
    .from(user)
    .where(eq(user.username, username));
  if (!target) throw new Error(`No account uses the username "${username}".`);
  console.log(`Changing the password for ${target.name} (${target.role}).`);

  const password = await ask("New password: ", { isSecret: true });
  const confirmedPassword = await ask("Confirm new password: ", { isSecret: true });
  if (password !== confirmedPassword) throw new Error("Passwords do not match. Nothing was changed.");

  const parsed = newPassword.safeParse(password);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);

  const passwordHash = await (await auth.$context).password.hash(parsed.data);
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(account)
      .set({ password: passwordHash })
      .where(and(eq(account.userId, target.id), eq(account.providerId, "credential")))
      .returning({ id: account.id });
    if (updated.length !== 1) throw new Error("This account has no password to change. Nothing was changed.");
    await tx.delete(session).where(eq(session.userId, target.id));
  });

  console.log(`Password changed. ${target.name} has been signed out everywhere.`);
}

resetPassword()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    closePrompt();
    await db.$client.end();
  });

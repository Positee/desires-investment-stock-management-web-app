import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../src/db";
import { user } from "../src/db/schema";
import { auth, USERNAME_PATTERN } from "../src/lib/auth";
import { ROLES } from "../src/lib/permissions";
import { ask, closePrompt } from "./prompt";

const superAdminInput = z.object({
  name: z.string().trim().min(1, "Name is required."),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(30, "Username must be at most 30 characters.")
    .regex(USERNAME_PATTERN, "Username can only use letters, numbers, underscores, dots and hyphens."),
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

async function createSuperAdmin() {
  const [existingSuperAdmin] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, ROLES.superAdmin))
    .limit(1);

  if (existingSuperAdmin) {
    throw new Error("A super admin already exists. Create other accounts from inside the app.");
  }

  const input = {
    name: await ask("Full name: "),
    username: await ask("Username: "),
    email: await ask("Email: "),
    password: await ask("Password: ", { isSecret: true }),
  };
  const confirmedPassword = await ask("Confirm password: ", { isSecret: true });

  if (input.password !== confirmedPassword) {
    throw new Error("Passwords do not match.");
  }

  const parsed = superAdminInput.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((issue) => issue.message).join("\n"));
  }

  const { name, username, email, password } = parsed.data;
  await auth.api.createUser({
    body: {
      name,
      email,
      password,
      role: ROLES.superAdmin,
      data: { username, displayUsername: username },
    },
  });

  console.log(`Super admin "${username}" created. You can now sign in.`);
}

createSuperAdmin()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    closePrompt();
    await db.$client.end();
  });

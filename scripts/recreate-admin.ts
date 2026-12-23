import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { user, account } from "../src/db/schema";
import { auth } from "../src/lib/auth";
import { ROLES } from "../src/lib/permissions";

const username = "ibukun";
const password = "watermelon";
const name = "Ibukun";
const email = "ibukun@example.com";

async function recreateAdmin() {
  // Delete existing user and account
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.username, username))
    .limit(1);

  if (existingUser) {
    await db.delete(account).where(eq(account.userId, existingUser.id));
    await db.delete(user).where(eq(user.id, existingUser.id));
    console.log("Deleted existing user.");
  }

  // Create user using better-auth's API (handles password hashing correctly)
  await auth.api.createUser({
    body: {
      name,
      email,
      password,
      role: ROLES.superAdmin,
      data: { username, displayUsername: username },
    },
  });

  const [createdUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (!createdUser) {
    throw new Error("Failed to create user");
  }

  console.log(`Super admin "${username}" created with id ${createdUser.id}`);
  console.log("You can now sign in with username: ibukun, password: watermelon");
}

recreateAdmin().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

export function getUserAccounts() {
  return db
    .select({
      id: user.id,
      name: user.name,
      username: user.username,
      displayUsername: user.displayUsername,
      phone: user.phone,
      email: user.email,
      role: user.role,
      banned: user.banned,
    })
    .from(user)
    .orderBy(asc(user.name), asc(user.id));
}

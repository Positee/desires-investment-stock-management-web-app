import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { staffRecords, user } from "@/db/schema";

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
      staffId: staffRecords.id,
    })
    .from(user)
    .leftJoin(staffRecords, eq(staffRecords.userId, user.id))
    .orderBy(asc(user.name), asc(user.id));
}

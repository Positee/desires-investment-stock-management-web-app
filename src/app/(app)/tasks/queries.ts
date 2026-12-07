import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";

export function getTasksForUser(userId: string) {
  return db
    .select({ id: tasks.id, text: tasks.text, isDone: tasks.isDone })
    .from(tasks)
    .where(eq(tasks.userId, userId))
    .orderBy(asc(tasks.id));
}

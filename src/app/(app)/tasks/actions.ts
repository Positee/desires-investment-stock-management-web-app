"use server";

import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentUser } from "@/lib/session";
import { TASK_LIMIT, TASK_MAX_LENGTH } from "@/lib/tasks";

const taskText = z.string().trim().min(1).max(TASK_MAX_LENGTH);
const taskId = z.number().int().positive();

export async function addTask(text: string): Promise<ActionResult<{ id: number }>> {
  const currentUser = await getCurrentUser();
  const parsed = taskText.safeParse(text);
  if (!parsed.success) {
    return { ok: false, error: `A task needs 1 to ${TASK_MAX_LENGTH} characters.` };
  }

  const [{ openTasks }] = await db
    .select({ openTasks: count() })
    .from(tasks)
    .where(eq(tasks.userId, currentUser.id));
  if (openTasks >= TASK_LIMIT) {
    return { ok: false, error: `You can keep up to ${TASK_LIMIT} tasks at a time.` };
  }

  const [created] = await db
    .insert(tasks)
    .values({ userId: currentUser.id, text: parsed.data })
    .returning({ id: tasks.id });
  return { ok: true, data: created };
}

export async function setTaskDone(id: number, isDone: boolean): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  const parsedId = taskId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That task doesn't exist." };

  const updated = await db
    .update(tasks)
    .set({ isDone, completedAt: isDone ? new Date() : null })
    .where(and(eq(tasks.id, parsedId.data), eq(tasks.userId, currentUser.id)))
    .returning({ id: tasks.id });
  if (updated.length === 0) return { ok: false, error: "That task doesn't exist." };

  return { ok: true, data: null };
}

export async function clearCompletedTasks(): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  await db.delete(tasks).where(and(eq(tasks.userId, currentUser.id), eq(tasks.isDone, true)));
  return { ok: true, data: null };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { staffRecords } from "@/db/schema";
import { toFieldErrors } from "@/lib/action-result";
import { parseIsoDate } from "@/lib/dates";
import { parseNairaToKobo } from "@/lib/money";
import { requireSuperAdmin } from "@/lib/session";

export type StaffFormState = { error?: string; fieldErrors?: Record<string, string> };

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((value) => value || null);
const staffInput = z.object({
  name: z.string().trim().min(1, "Enter the staff member's name.").max(120),
  phone1: z.string().trim().min(1, "Enter a primary phone number.").max(40),
  phone2: optionalText(40),
  address: z.string().trim().min(1, "Enter an address.").max(500),
  qualification: optionalText(160),
  dateOfBirth: z.string().trim().refine((value) => !value || parseIsoDate(value) !== null, "Enter a valid date.").transform((value) => value || null),
  guarantorName: optionalText(120),
  guarantorPhone: optionalText(40),
  salary: z.string().trim().transform((value, ctx) => {
    const salaryKobo = parseNairaToKobo(value);
    if (salaryKobo === null) {
      ctx.addIssue({ code: "custom", message: "Enter a salary such as 150,000.00." });
      return z.NEVER;
    }
    return salaryKobo;
  }),
});

export async function saveStaffAction(id: number | null, _state: StaffFormState, formData: FormData): Promise<StaffFormState> {
  await requireSuperAdmin();
  const parsed = staffInput.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: "Check the staff details and try again.", fieldErrors: toFieldErrors(parsed.error) };

  const { salary, ...details } = parsed.data;
  if (id === null) {
    await db.insert(staffRecords).values({ ...details, salaryKobo: salary });
  } else {
    const result = await db.update(staffRecords).set({ ...details, salaryKobo: salary }).where(eq(staffRecords.id, id));
    if (!result.changes) return { error: "This staff record no longer exists." };
  }

  revalidatePath("/staff");
  redirect("/staff");
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { companySettings } from "@/db/schema";
import { requireSuperAdmin } from "@/lib/session";
import { z } from "zod";

const companyDetailsInput = z.object({
  companyName: z.string().trim().min(1, "Enter a company name.").max(160),
  tagline: z.string().trim().max(200),
  address: z.string().trim().max(500),
  phone: z.string().trim().max(120),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]).transform((value) => value || null),
});

export async function saveCompanySettings(formData: FormData) {
  await requireSuperAdmin();
  const parsed = companyDetailsInput.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) redirect("/settings/company?error=invalid");

  await db.insert(companySettings).values({ id: 1, ...parsed.data }).onConflictDoUpdate({
    target: companySettings.id,
    set: parsed.data,
  });
  revalidatePath("/settings/company");
  revalidatePath("/products/price-list");
  redirect("/settings/company?saved=1");
}

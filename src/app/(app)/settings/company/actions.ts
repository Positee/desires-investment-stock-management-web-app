"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { companySettings } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { COMPANY_SETTINGS_ID } from "@/lib/company";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { optionalEmail, optionalText } from "@/lib/validation";
import { getCompanyDetails } from "./queries";

const companyInput = z.object({
  companyName: z.string().trim().min(1, "Enter the company name.").max(160, "Keep the name under 160 characters."),
  tagline: optionalText(200, "tagline"),
  address: optionalText(500, "address"),
  phone: optionalText(120, "phone numbers"),
  email: optionalEmail,
  website: optionalText(200, "website"),
  registrationNumber: optionalText(40, "RC number"),
  vatNumber: optionalText(40, "VAT number"),
});

export type CompanyInput = z.input<typeof companyInput>;

export async function saveCompanySettings(input: CompanyInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) {
    return { ok: false, error: "Only a super admin can change the company settings." };
  }

  const parsed = companyInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the company details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const next = parsed.data;
  const current = await getCompanyDetails();
  const changes = Object.fromEntries(
    (Object.keys(next) as (keyof typeof next)[])
      .filter((field) => next[field] !== current[field])
      .map((field) => [field, { from: current[field], to: next[field] }]),
  );
  if (Object.keys(changes).length === 0) return { ok: true, data: null };

  await db.transaction(async (tx) => {
    await tx
      .insert(companySettings)
      .values({ id: COMPANY_SETTINGS_ID, ...next })
      .onConflictDoUpdate({ target: companySettings.id, set: { ...next, updatedAt: new Date() } });
    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.companyUpdated,
      entityType: "company",
      entityId: COMPANY_SETTINGS_ID,
      changes,
    });
  });

  refresh();
  return { ok: true, data: null };
}

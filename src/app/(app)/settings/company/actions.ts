"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { companySettings, suppliers } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { COMPANY_SETTINGS_ID, DEFAULT_COMPANY_DETAILS } from "@/lib/company";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { optionalEmail, optionalPhoneList, optionalText } from "@/lib/validation";

const companyInput = z.object({
  companyName: z.string().trim().min(1, "Enter the company name.").max(160, "Keep the name under 160 characters."),
  tagline: optionalText(200, "tagline"),
  address: optionalText(500, "address"),
  phone: optionalPhoneList(120),
  email: optionalEmail,
  website: optionalText(200, "website"),
  registrationNumber: optionalText(40, "RC number"),
  vatNumber: optionalText(40, "VAT number"),
});

const defaultSupplierInput = z.number().int().positive().nullable();

const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can change the settings.";

export type CompanyInput = z.input<typeof companyInput>;

export async function saveCompanySettings(input: CompanyInput): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) {
    return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  }

  const parsed = companyInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the company details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const next = parsed.data;
  await db.transaction(async (tx) => {
    await tx
      .insert(companySettings)
      .values({ id: COMPANY_SETTINGS_ID, ...DEFAULT_COMPANY_DETAILS })
      .onConflictDoNothing();
    const [current] = await tx
      .select()
      .from(companySettings)
      .where(eq(companySettings.id, COMPANY_SETTINGS_ID))
      .for("update");
    const changes = Object.fromEntries(
      (Object.keys(next) as (keyof typeof next)[])
        .filter((field) => next[field] !== current[field])
        .map((field) => [field, { from: current[field], to: next[field] }]),
    );
    if (Object.keys(changes).length === 0) return;

    await tx.update(companySettings).set(next).where(eq(companySettings.id, COMPANY_SETTINGS_ID));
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

export async function saveDefaultSupplier(supplierId: number | null): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  const parsed = defaultSupplierInput.safeParse(supplierId);
  if (!parsed.success) return { ok: false, error: "Choose a supplier from the list." };
  const next = parsed.data;

  const isAvailable = await db.transaction(async (tx) => {
    if (next !== null) {
      const [supplier] = await tx
        .select({ archivedAt: suppliers.archivedAt })
        .from(suppliers)
        .where(eq(suppliers.id, next))
        .for("share");
      if (!supplier || supplier.archivedAt) return false;
    }

    await tx
      .insert(companySettings)
      .values({ id: COMPANY_SETTINGS_ID, ...DEFAULT_COMPANY_DETAILS })
      .onConflictDoNothing();
    const [current] = await tx
      .select({ defaultSupplierId: companySettings.defaultSupplierId })
      .from(companySettings)
      .where(eq(companySettings.id, COMPANY_SETTINGS_ID))
      .for("update");
    if (current.defaultSupplierId === next) return true;

    await tx
      .update(companySettings)
      .set({ defaultSupplierId: next })
      .where(eq(companySettings.id, COMPANY_SETTINGS_ID));
    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.companyUpdated,
      entityType: "company",
      entityId: COMPANY_SETTINGS_ID,
      changes: { defaultSupplierId: { from: current.defaultSupplierId, to: next } },
    });
    return true;
  });
  if (!isAvailable) return { ok: false, error: "That supplier has been archived or no longer exists." };

  refresh();
  return { ok: true, data: null };
}

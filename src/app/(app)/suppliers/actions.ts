"use server";

import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { contactInput, type ContactInput, type ContactOption } from "@/lib/contacts";
import { getCurrentUser } from "@/lib/session";

export type SupplierOption = ContactOption;

export async function createSupplier(input: ContactInput): Promise<ActionResult<SupplierOption>> {
  const currentUser = await getCurrentUser();
  const parsed = contactInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the supplier details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const supplier = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(suppliers)
      .values({ ...parsed.data, createdById: currentUser.id })
      .returning({ id: suppliers.id, name: suppliers.name, phone: suppliers.phone });

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.supplierCreated,
      entityType: "supplier",
      entityId: created.id,
      changes: parsed.data,
    });

    return created;
  });

  return { ok: true, data: supplier };
}

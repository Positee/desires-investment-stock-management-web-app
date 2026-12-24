"use server";

import { and, asc, eq, inArray, sum } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  companySettings,
  products,
  purchases,
  supplierContacts,
  supplierLogos,
  supplierProducts,
  suppliers,
} from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import { contactInput, type ContactInput, type ContactOption } from "@/lib/contacts";
import { formatKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { PICTURE_ERROR, readPicture } from "@/lib/pictures";
import { getCurrentUser } from "@/lib/session";
import {
  CONTACT_NAME_MAX_LENGTH,
  MAX_SUPPLIER_CONTACTS,
  MAX_SUPPLIER_PRODUCTS,
  SUPPLIER_ADDRESS_MAX_LENGTH,
  SUPPLIER_DESCRIPTION_MAX_LENGTH,
  SUPPLIER_NAME_MAX_LENGTH,
  SUPPLIER_NOTES_MAX_LENGTH,
} from "@/lib/suppliers";
import { optionalEmail, optionalPhone, optionalText } from "@/lib/validation";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const supplierContactInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the contact's name.")
    .max(CONTACT_NAME_MAX_LENGTH, `Keep the name under ${CONTACT_NAME_MAX_LENGTH} characters.`),
  phone: optionalPhone,
  email: optionalEmail,
});

const supplierInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the supplier's name.")
    .max(SUPPLIER_NAME_MAX_LENGTH, `Keep the name under ${SUPPLIER_NAME_MAX_LENGTH} characters.`),
  description: optionalText(SUPPLIER_DESCRIPTION_MAX_LENGTH, "description"),
  phone: optionalPhone,
  email: optionalEmail,
  address: optionalText(SUPPLIER_ADDRESS_MAX_LENGTH, "address"),
  notes: optionalText(SUPPLIER_NOTES_MAX_LENGTH, "notes"),
  contacts: z
    .array(supplierContactInput)
    .max(MAX_SUPPLIER_CONTACTS, `A supplier can have up to ${MAX_SUPPLIER_CONTACTS} contacts.`),
  productIds: z
    .array(z.number().int().positive())
    .max(MAX_SUPPLIER_PRODUCTS, `A supplier can offer up to ${MAX_SUPPLIER_PRODUCTS} products.`)
    .refine((ids) => new Set(ids).size === ids.length, "Each product can only be listed once."),
  logo: z.union([z.instanceof(Blob), z.enum(["keep", "remove"])]).default("keep"),
});

export type SupplierInput = z.input<typeof supplierInput>;
type SupplierValues = z.output<typeof supplierInput>;

export type SupplierOption = ContactOption;

const MISSING_SUPPLIER_ERROR = "This supplier no longer exists.";
const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can archive or restore a supplier.";
const MISSING_PRODUCT_ERROR = "One of the products no longer exists. Refresh the page and try again.";

class SupplierRejectedError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

async function parseSupplier(input: SupplierInput) {
  const rejected = (fieldErrors: Record<string, string>) => ({
    ok: false as const,
    result: { ok: false as const, error: "Check the supplier details.", fieldErrors },
  });

  const parsed = supplierInput.safeParse(input);
  if (!parsed.success) return rejected(toFieldErrors(parsed.error));

  const { logo, ...data } = parsed.data;
  const logoData = logo instanceof Blob ? await readPicture(logo) : null;
  if (logo instanceof Blob && !logoData) return rejected({ logo: PICTURE_ERROR });
  return { ok: true as const, data, logoData, removeLogo: logo === "remove" };
}

async function assertProductsExist(tx: Transaction, productIds: number[]) {
  if (productIds.length === 0) return;
  const found = await tx.select({ id: products.id }).from(products).where(inArray(products.id, productIds));
  if (found.length !== productIds.length) throw new SupplierRejectedError(MISSING_PRODUCT_ERROR);
}

async function insertContactsAndProducts(
  tx: Transaction,
  supplierId: number,
  contacts: SupplierValues["contacts"],
  productIds: number[],
) {
  if (contacts.length > 0) {
    await tx.insert(supplierContacts).values(contacts.map((contact) => ({ ...contact, supplierId })));
  }
  if (productIds.length > 0) {
    await tx.insert(supplierProducts).values(productIds.map((productId) => ({ supplierId, productId })));
  }
}

function rejectionResult(error: unknown) {
  if (error instanceof SupplierRejectedError) {
    return { ok: false as const, error: error.message, fieldErrors: error.fieldErrors };
  }
  throw error;
}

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

export async function createSupplierProfile(input: SupplierInput): Promise<ActionResult<{ id: number }>> {
  const currentUser = await getCurrentUser();
  const parsed = await parseSupplier(input);
  if (!parsed.ok) return parsed.result;

  const { contacts, productIds, ...details } = parsed.data;

  try {
    const supplierId = await db.transaction(async (tx) => {
      await assertProductsExist(tx, productIds);

      const [created] = await tx
        .insert(suppliers)
        .values({ ...details, createdById: currentUser.id })
        .returning({ id: suppliers.id });
      await insertContactsAndProducts(tx, created.id, contacts, productIds);
      if (parsed.logoData) {
        await tx.insert(supplierLogos).values({ supplierId: created.id, data: parsed.logoData });
      }

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.supplierCreated,
        entityType: "supplier",
        entityId: created.id,
        changes: { ...parsed.data, hasLogo: Boolean(parsed.logoData) },
      });

      return created.id;
    });

    return { ok: true, data: { id: supplierId } };
  } catch (error) {
    return rejectionResult(error);
  }
}

export async function updateSupplier(
  supplierId: number,
  input: SupplierInput,
): Promise<ActionResult<{ id: number }>> {
  const currentUser = await getCurrentUser();
  if (!Number.isSafeInteger(supplierId) || supplierId < 1) return { ok: false, error: MISSING_SUPPLIER_ERROR };

  const parsed = await parseSupplier(input);
  if (!parsed.ok) return parsed.result;

  const { contacts, productIds, ...details } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          name: suppliers.name,
          description: suppliers.description,
          phone: suppliers.phone,
          email: suppliers.email,
          address: suppliers.address,
          notes: suppliers.notes,
        })
        .from(suppliers)
        .where(eq(suppliers.id, supplierId))
        .for("update");
      if (!current) throw new SupplierRejectedError(MISSING_SUPPLIER_ERROR);

      const [currentContacts, currentProducts] = await Promise.all([
        tx
          .select({ name: supplierContacts.name, phone: supplierContacts.phone, email: supplierContacts.email })
          .from(supplierContacts)
          .where(eq(supplierContacts.supplierId, supplierId))
          .orderBy(asc(supplierContacts.id)),
        tx
          .select({ productId: supplierProducts.productId })
          .from(supplierProducts)
          .where(eq(supplierProducts.supplierId, supplierId))
          .orderBy(asc(supplierProducts.id)),
      ]);
      const currentProductIds = currentProducts.map((row) => row.productId);

      const changes: Record<string, unknown> = Object.fromEntries(
        (Object.keys(details) as (keyof typeof details)[])
          .filter((field) => details[field] !== current[field])
          .map((field) => [field, { from: current[field], to: details[field] }]),
      );
      if (JSON.stringify(currentContacts) !== JSON.stringify(contacts)) {
        changes.contacts = { from: currentContacts, to: contacts };
      }
      const addedProductIds = productIds.filter((productId) => !currentProductIds.includes(productId));
      const removedProductIds = currentProductIds.filter((productId) => !productIds.includes(productId));
      if (addedProductIds.length > 0 || removedProductIds.length > 0) {
        changes.productIds = { from: currentProductIds, to: productIds };
      }
      if (parsed.logoData) {
        await tx
          .insert(supplierLogos)
          .values({ supplierId, data: parsed.logoData })
          .onConflictDoUpdate({
            target: supplierLogos.supplierId,
            set: { data: parsed.logoData, updatedAt: new Date() },
          });
        changes.logo = "replaced";
      }
      if (parsed.removeLogo) {
        const removed = await tx
          .delete(supplierLogos)
          .where(eq(supplierLogos.supplierId, supplierId))
          .returning({ id: supplierLogos.id });
        if (removed.length > 0) changes.logo = "removed";
      }
      if (Object.keys(changes).length === 0) return;

      await assertProductsExist(tx, addedProductIds);
      await tx.update(suppliers).set(details).where(eq(suppliers.id, supplierId));
      if (changes.contacts) {
        await tx.delete(supplierContacts).where(eq(supplierContacts.supplierId, supplierId));
      }
      if (removedProductIds.length > 0) {
        await tx
          .delete(supplierProducts)
          .where(
            and(eq(supplierProducts.supplierId, supplierId), inArray(supplierProducts.productId, removedProductIds)),
          );
      }
      await insertContactsAndProducts(tx, supplierId, changes.contacts ? contacts : [], addedProductIds);

      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.supplierUpdated,
        entityType: "supplier",
        entityId: supplierId,
        changes,
      });
    });
  } catch (error) {
    return rejectionResult(error);
  }

  return { ok: true, data: { id: supplierId } };
}

export async function setSupplierArchived(supplierId: number, archive: boolean): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!Number.isSafeInteger(supplierId) || supplierId < 1) return { ok: false, error: MISSING_SUPPLIER_ERROR };

  try {
    await db.transaction(async (tx) => {
      const [supplier] = await tx
        .select({ archivedAt: suppliers.archivedAt })
        .from(suppliers)
        .where(eq(suppliers.id, supplierId))
        .for("update");
      if (!supplier) throw new SupplierRejectedError(MISSING_SUPPLIER_ERROR);
      if ((supplier.archivedAt !== null) === archive) return;

      if (archive) {
        const [balance] = await tx
          .select({
            amountDueKobo: sum(purchases.amountDueKobo).mapWith(Number),
            creditKobo: sum(purchases.creditKobo).mapWith(Number),
          })
          .from(purchases)
          .where(and(eq(purchases.supplierId, supplierId), eq(purchases.status, "completed")));
        if (balance.amountDueKobo) {
          throw new SupplierRejectedError(
            `You still owe this supplier ${formatKobo(balance.amountDueKobo)}. Record the payment first.`,
          );
        }
        if (balance.creditKobo) {
          throw new SupplierRejectedError(
            `This supplier still holds ${formatKobo(balance.creditKobo)} of your money in credit. Clear it on the purchase first.`,
          );
        }
        const [defaultUse] = await tx
          .select({ id: companySettings.id })
          .from(companySettings)
          .where(eq(companySettings.defaultSupplierId, supplierId));
        if (defaultUse) {
          throw new SupplierRejectedError("This is the default supplier. Choose another one or remove it in Settings first.");
        }
      }

      await tx
        .update(suppliers)
        .set({ archivedAt: archive ? new Date() : null })
        .where(eq(suppliers.id, supplierId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: archive ? AUDIT_ACTIONS.supplierArchived : AUDIT_ACTIONS.supplierRestored,
        entityType: "supplier",
        entityId: supplierId,
        changes: { archived: { from: !archive, to: archive } },
      });
    });
  } catch (error) {
    return rejectionResult(error);
  }

  refresh();
  return { ok: true, data: null };
}

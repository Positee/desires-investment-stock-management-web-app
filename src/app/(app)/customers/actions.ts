"use server";

import { and, asc, eq, gt, inArray, sql, sum } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { customers, saleBalanceEntries, sales } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import {
  CUSTOMER_ADDRESS_MAX_LENGTH,
  CUSTOMER_MAX_ADDITIONAL_PHONES,
  CUSTOMER_NAME_MAX_LENGTH,
  CUSTOMER_NOTES_MAX_LENGTH,
  CUSTOMER_TYPES,
  type CustomerType,
} from "@/lib/customers";
import { formatKobo, parseNairaToKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { balanceReason, optionalEmail, optionalText, requiredPhone } from "@/lib/validation";

const customerInput = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter the customer's name.")
      .max(CUSTOMER_NAME_MAX_LENGTH, `Keep the name under ${CUSTOMER_NAME_MAX_LENGTH} characters.`),
    phone: requiredPhone("Enter the customer's phone number."),
    additionalPhones: z
      .array(requiredPhone("Enter a phone number, or remove this one."))
      .max(CUSTOMER_MAX_ADDITIONAL_PHONES, `Add up to ${CUSTOMER_MAX_ADDITIONAL_PHONES} more phone numbers.`)
      .optional(),
    email: optionalEmail,
    customerType: z.enum(CUSTOMER_TYPES, "Choose a customer type."),
    address: optionalText(CUSTOMER_ADDRESS_MAX_LENGTH, "address"),
    notes: optionalText(CUSTOMER_NOTES_MAX_LENGTH, "notes"),
    creditLimit: z
      .string()
      .optional()
      .transform((value, context) => {
        if (value === undefined) return undefined;
        if (!value.trim()) return null;
        const kobo = parseNairaToKobo(value);
        if (kobo === null) {
          context.addIssue({ code: "custom", message: "Enter a credit limit like 500,000.00, or leave it empty." });
          return z.NEVER;
        }
        return kobo;
      }),
  })
  .superRefine(({ phone, additionalPhones = [] }, context) => {
    additionalPhones.forEach((additionalPhone, index) => {
      if (additionalPhone === phone || additionalPhones.indexOf(additionalPhone) !== index) {
        context.addIssue({
          code: "custom",
          path: ["additionalPhones", index],
          message: "This number is already on the list.",
        });
      }
    });
  });

export type CustomerInput = z.input<typeof customerInput>;

export type CustomerOption = {
  id: number;
  name: string;
  phone: string | null;
  additionalPhones: string[];
  customerType: CustomerType;
  creditLimitKobo: number | null;
  outstandingKobo: number;
};

const CREDIT_LIMIT_ERROR = "Only a super admin can set a credit limit.";
const SUPER_ADMIN_ONLY_ERROR = "Only a super admin can do this.";
const MISSING_CUSTOMER_ERROR = "This customer no longer exists.";

class CustomerRejectedError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

export async function createCustomer(input: CustomerInput): Promise<ActionResult<CustomerOption>> {
  const currentUser = await getCurrentUser();
  const parsed = customerInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the customer details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { creditLimit, additionalPhones = [], ...details } = parsed.data;
  if (creditLimit != null && currentUser.role !== ROLES.superAdmin) {
    return { ok: false, error: "Check the customer details.", fieldErrors: { creditLimit: CREDIT_LIMIT_ERROR } };
  }
  const values = { ...details, additionalPhones, creditLimitKobo: creditLimit ?? null };

  const customer = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(customers)
      .values({ ...values, createdById: currentUser.id })
      .returning({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        additionalPhones: customers.additionalPhones,
        customerType: customers.customerType,
        creditLimitKobo: customers.creditLimitKobo,
      });

    await recordAudit(tx, {
      actorId: currentUser.id,
      action: AUDIT_ACTIONS.customerCreated,
      entityType: "customer",
      entityId: created.id,
      changes: values,
    });

    return created;
  });

  return { ok: true, data: { ...customer, outstandingKobo: 0 } };
}

export async function updateCustomer(
  customerId: number,
  input: CustomerInput,
): Promise<ActionResult<{ id: number }>> {
  const currentUser = await getCurrentUser();
  if (!Number.isSafeInteger(customerId) || customerId < 1) return { ok: false, error: MISSING_CUSTOMER_ERROR };

  const parsed = customerInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the customer details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { creditLimit, additionalPhones, ...details } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          name: customers.name,
          phone: customers.phone,
          additionalPhones: customers.additionalPhones,
          email: customers.email,
          customerType: customers.customerType,
          address: customers.address,
          notes: customers.notes,
          creditLimitKobo: customers.creditLimitKobo,
        })
        .from(customers)
        .where(eq(customers.id, customerId))
        .for("update");
      if (!current) throw new CustomerRejectedError(MISSING_CUSTOMER_ERROR);

      const next = {
        ...details,
        additionalPhones: additionalPhones ?? current.additionalPhones,
        creditLimitKobo: creditLimit === undefined ? current.creditLimitKobo : creditLimit,
      };
      if (next.creditLimitKobo !== current.creditLimitKobo && currentUser.role !== ROLES.superAdmin) {
        throw new CustomerRejectedError("Check the customer details.", { creditLimit: CREDIT_LIMIT_ERROR });
      }

      const changes = Object.fromEntries(
        (Object.keys(next) as (keyof typeof next)[])
          .filter((field) => JSON.stringify(next[field]) !== JSON.stringify(current[field]))
          .map((field) => [field, { from: current[field], to: next[field] }]),
      );
      if (Object.keys(changes).length === 0) return;

      await tx.update(customers).set(next).where(eq(customers.id, customerId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.customerUpdated,
        entityType: "customer",
        entityId: customerId,
        changes,
      });
    });
  } catch (error) {
    if (error instanceof CustomerRejectedError) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    throw error;
  }

  return { ok: true, data: { id: customerId } };
}

export async function writeOffCustomerBalance(
  customerId: number,
  expectedAmountKobo: number,
  reason: string,
): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!Number.isSafeInteger(customerId) || customerId < 1) return { ok: false, error: MISSING_CUSTOMER_ERROR };
  const parsedReason = balanceReason.safeParse(reason);
  if (!parsedReason.success) return { ok: false, error: parsedReason.error.issues[0].message };

  try {
    await db.transaction(async (tx) => {
      const [customer] = await tx
        .select({ id: customers.id })
        .from(customers)
        .where(eq(customers.id, customerId))
        .for("update");
      if (!customer) throw new CustomerRejectedError(MISSING_CUSTOMER_ERROR);

      const unpaidSales = await tx
        .select({ saleId: sales.id, amountKobo: sales.amountDueKobo })
        .from(sales)
        .where(and(eq(sales.customerId, customerId), eq(sales.status, "completed"), gt(sales.amountDueKobo, 0)))
        .orderBy(asc(sales.id))
        .for("update");
      const amountKobo = unpaidSales.reduce((total, sale) => total + sale.amountKobo, 0);
      if (amountKobo === 0 || amountKobo !== expectedAmountKobo) {
        throw new CustomerRejectedError("What this customer owes has changed. Refresh the page and check it again.");
      }

      await tx.insert(saleBalanceEntries).values(
        unpaidSales.map((sale) => ({
          ...sale,
          kind: "write_off" as const,
          reason: parsedReason.data,
          createdById: currentUser.id,
        })),
      );
      await tx
        .update(sales)
        .set({ writtenOffKobo: sql`${sales.writtenOffKobo} + ${sales.amountDueKobo}`, amountDueKobo: 0 })
        .where(
          inArray(
            sales.id,
            unpaidSales.map((sale) => sale.saleId),
          ),
        );
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: AUDIT_ACTIONS.customerBalanceWrittenOff,
        entityType: "customer",
        entityId: customerId,
        changes: { amountKobo, reason: parsedReason.data, sales: unpaidSales },
      });
    });
  } catch (error) {
    if (error instanceof CustomerRejectedError) return { ok: false, error: error.message };
    throw error;
  }

  refresh();
  return { ok: true, data: null };
}

export async function setCustomerArchived(customerId: number, archive: boolean): Promise<ActionResult<null>> {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== ROLES.superAdmin) return { ok: false, error: SUPER_ADMIN_ONLY_ERROR };
  if (!Number.isSafeInteger(customerId) || customerId < 1) return { ok: false, error: MISSING_CUSTOMER_ERROR };

  try {
    await db.transaction(async (tx) => {
      const [customer] = await tx
        .select({ archivedAt: customers.archivedAt })
        .from(customers)
        .where(eq(customers.id, customerId))
        .for("update");
      if (!customer) throw new CustomerRejectedError(MISSING_CUSTOMER_ERROR);
      if ((customer.archivedAt !== null) === archive) return;

      if (archive) {
        const [balance] = await tx
          .select({
            amountDueKobo: sum(sales.amountDueKobo).mapWith(Number),
            creditKobo: sum(sales.creditKobo).mapWith(Number),
          })
          .from(sales)
          .where(and(eq(sales.customerId, customerId), eq(sales.status, "completed")));
        if (balance.amountDueKobo) {
          throw new CustomerRejectedError(
            `This customer still owes ${formatKobo(balance.amountDueKobo)}. Record the payment or write it off first.`,
          );
        }
        if (balance.creditKobo) {
          throw new CustomerRejectedError(
            `This customer still has ${formatKobo(balance.creditKobo)} in credit. Clear it on the sale first.`,
          );
        }
      }

      await tx
        .update(customers)
        .set({ archivedAt: archive ? new Date() : null })
        .where(eq(customers.id, customerId));
      await recordAudit(tx, {
        actorId: currentUser.id,
        action: archive ? AUDIT_ACTIONS.customerArchived : AUDIT_ACTIONS.customerRestored,
        entityType: "customer",
        entityId: customerId,
        changes: { archived: { from: !archive, to: archive } },
      });
    });
  } catch (error) {
    if (error instanceof CustomerRejectedError) return { ok: false, error: error.message };
    throw error;
  }

  refresh();
  return { ok: true, data: null };
}

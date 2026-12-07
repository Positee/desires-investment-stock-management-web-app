"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { toFieldErrors, type ActionResult } from "@/lib/action-result";
import { AUDIT_ACTIONS, recordAudit } from "@/lib/audit";
import {
  CUSTOMER_ADDRESS_MAX_LENGTH,
  CUSTOMER_NAME_MAX_LENGTH,
  CUSTOMER_NOTES_MAX_LENGTH,
  CUSTOMER_TYPES,
  EMAIL_MAX_LENGTH,
  normalizePhone,
  type CustomerType,
} from "@/lib/customers";
import { parseNairaToKobo } from "@/lib/money";
import { ROLES } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";

const optionalText = (maxLength: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `Keep the ${label} under ${maxLength} characters.`)
    .optional()
    .transform((value) => value || null);

const customerInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the customer's name.")
    .max(CUSTOMER_NAME_MAX_LENGTH, `Keep the name under ${CUSTOMER_NAME_MAX_LENGTH} characters.`),
  phone: z.string().transform((value, context) => {
    const phone = normalizePhone(value);
    if (!phone) {
      context.addIssue({
        code: "custom",
        message: value.trim() ? "Enter a phone number like 0803 123 4567." : "Enter the customer's phone number.",
      });
      return z.NEVER;
    }
    return phone;
  }),
  email: z
    .string()
    .trim()
    .max(EMAIL_MAX_LENGTH)
    .refine((value) => !value || z.email().safeParse(value).success, "Enter an email like name@example.com.")
    .optional()
    .transform((value) => value || null),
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
});

export type CustomerInput = z.input<typeof customerInput>;

export type CustomerOption = {
  id: number;
  name: string;
  phone: string | null;
  customerType: CustomerType;
  creditLimitKobo: number | null;
  outstandingKobo: number;
};

const CREDIT_LIMIT_ERROR = "Only a super admin can set a credit limit.";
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

  const { creditLimit, ...details } = parsed.data;
  if (creditLimit != null && currentUser.role !== ROLES.superAdmin) {
    return { ok: false, error: "Check the customer details.", fieldErrors: { creditLimit: CREDIT_LIMIT_ERROR } };
  }
  const values = { ...details, creditLimitKobo: creditLimit ?? null };

  const customer = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(customers)
      .values({ ...values, createdById: currentUser.id })
      .returning({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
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

  const { creditLimit, ...details } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select({
          name: customers.name,
          phone: customers.phone,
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
        creditLimitKobo: creditLimit === undefined ? current.creditLimitKobo : creditLimit,
      };
      if (next.creditLimitKobo !== current.creditLimitKobo && currentUser.role !== ROLES.superAdmin) {
        throw new CustomerRejectedError("Check the customer details.", { creditLimit: CREDIT_LIMIT_ERROR });
      }

      const changes = Object.fromEntries(
        (Object.keys(next) as (keyof typeof next)[])
          .filter((field) => next[field] !== current[field])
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

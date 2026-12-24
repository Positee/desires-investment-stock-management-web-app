import { z } from "zod";
import { BALANCE_REASON_MAX_LENGTH } from "./balances";
import { businessToday } from "./dates";
import { findEmailProblem } from "./email";
import { parseNairaToKobo } from "./money";
import { findPhoneListProblem, parsePhone } from "./phone";
import { TRANSPORT_RATE_PROBLEM } from "./transport";

export const paymentInput = z.object({
  idempotencyKey: z.uuid(),
  expectedAmountDueKobo: z.number().int().nonnegative(),
  amount: z.string().transform((value, context) => {
    const kobo = parseNairaToKobo(value);
    if (!kobo) {
      context.addIssue({ code: "custom", message: "Enter an amount more than ₦0, like 25,000.00." });
      return z.NEVER;
    }
    return kobo;
  }),
});

export type PaymentInput = z.input<typeof paymentInput>;

const MAX_LINE_QUANTITY = 1_000_000;

export const optionalText = (maxLength: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `Keep the ${label} under ${maxLength} characters.`)
    .optional()
    .transform((value) => value || null);

export const requiredEmail = z.string().transform((value, context) => {
  const error = findEmailProblem(value);
  if (error) {
    context.addIssue({ code: "custom", message: error });
    return z.NEVER;
  }
  return value.trim().toLowerCase();
});

export const optionalEmail = z
  .string()
  .optional()
  .transform((value) => value?.trim() || null)
  .pipe(requiredEmail.nullable());

export const requiredPhone = (missingMessage: string) =>
  z.string().transform((value, context) => {
    const parsed = parsePhone(value);
    if (!parsed.ok) {
      context.addIssue({ code: "custom", message: value.trim() ? parsed.error : missingMessage });
      return z.NEVER;
    }
    return parsed.phone;
  });

export const optionalPhone = z
  .string()
  .optional()
  .transform((value) => value?.trim() || null)
  .pipe(requiredPhone("Enter a phone number.").nullable());

export const optionalPhoneList = (maxLength: number) =>
  optionalText(maxLength, "phone numbers").superRefine((value, context) => {
    const error = value && findPhoneListProblem(value);
    if (error) context.addIssue({ code: "custom", message: error });
  });

export const balanceReason = z
  .string()
  .trim()
  .min(1, "Enter a reason.")
  .max(BALANCE_REASON_MAX_LENGTH, `Keep the reason under ${BALANCE_REASON_MAX_LENGTH} characters.`);

export const nairaAmount = (message: string) =>
  z.string().transform((value, context) => {
    const kobo = parseNairaToKobo(value);
    if (kobo === null) {
      context.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return kobo;
  });

export const pastOrTodayDate = (label: string) =>
  z.iso
    .date(`Choose the ${label}.`)
    .refine((date) => date <= businessToday(), `The ${label} can't be in the future.`);

export const optionalPastDate = (label: string) =>
  z.union([z.literal("").transform(() => null), pastOrTodayDate(label)], `Choose a ${label} that isn't in the future.`);

const productLine = z.object({
  productId: z.number("Choose a product.").int().positive("Choose a product."),
  quantity: z
    .number("Enter a quantity.")
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(MAX_LINE_QUANTITY),
});

const linesOf = <Line extends typeof productLine>(line: Line) =>
  z
    .array(line)
    .min(1, "Add at least one product.")
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      "Each product can only appear once. Change the quantity instead.",
    );

export const productLines = linesOf(productLine);

export const purchaseLines = linesOf(
  productLine.extend({ unitPrice: nairaAmount("Enter the price for one, like 12,500.00.") }),
);

export const transportRate = nairaAmount(TRANSPORT_RATE_PROBLEM)
  .refine((kobo) => kobo > 0, TRANSPORT_RATE_PROBLEM)
  .nullable()
  .transform((kobo) => kobo ?? 0);

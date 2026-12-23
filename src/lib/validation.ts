import { z } from "zod";
import { EMAIL_MAX_LENGTH, normalizePhone } from "./customers";
import { businessToday } from "./dates";
import { parseNairaToKobo } from "./money";

const MAX_LINE_QUANTITY = 1_000_000;

export const optionalText = (maxLength: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `Keep the ${label} under ${maxLength} characters.`)
    .optional()
    .transform((value) => value || null);

export const optionalEmail = z
  .string()
  .trim()
  .max(EMAIL_MAX_LENGTH)
  .refine((value) => !value || z.email().safeParse(value).success, "Enter an email like name@example.com.")
  .optional()
  .transform((value) => value || null);

export const optionalPhone = z
  .string()
  .optional()
  .transform((value, context) => {
    if (!value?.trim()) return null;
    const phone = normalizePhone(value);
    if (!phone) {
      context.addIssue({ code: "custom", message: "Enter a phone number like 0803 123 4567, or leave it empty." });
      return z.NEVER;
    }
    return phone;
  });

export const requiredPhone = (missingMessage: string) =>
  z.string().transform((value, context) => {
    const phone = normalizePhone(value);
    if (!phone) {
      context.addIssue({
        code: "custom",
        message: value.trim() ? "Enter a phone number like 0803 123 4567." : missingMessage,
      });
      return z.NEVER;
    }
    return phone;
  });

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

export const productLines = z
  .array(
    z.object({
      productId: z.number("Choose a product.").int().positive("Choose a product."),
      quantity: z
        .number("Enter a quantity.")
        .int("Quantity must be a whole number.")
        .min(1, "Quantity must be at least 1.")
        .max(MAX_LINE_QUANTITY),
    }),
  )
  .min(1, "Add at least one product.")
  .refine(
    (items) => new Set(items.map((item) => item.productId)).size === items.length,
    "Each product can only appear once. Change the quantity instead.",
  );

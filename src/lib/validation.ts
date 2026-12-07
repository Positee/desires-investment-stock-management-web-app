import { z } from "zod";
import { businessToday } from "./dates";
import { parseNairaToKobo } from "./money";

const MAX_LINE_QUANTITY = 1_000_000;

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

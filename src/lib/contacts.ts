import { z } from "zod";

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => value || null);

export const contactInput = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(120),
  phone: optionalText(30),
  address: optionalText(200),
});

export type ContactInput = z.input<typeof contactInput>;

export type ContactOption = { id: number; name: string; phone: string | null };

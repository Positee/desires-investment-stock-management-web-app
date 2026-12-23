import { z } from "zod";
import { SUPPLIER_ADDRESS_MAX_LENGTH, SUPPLIER_NAME_MAX_LENGTH } from "./suppliers";
import { optionalPhone, optionalText } from "./validation";

export const contactInput = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(SUPPLIER_NAME_MAX_LENGTH),
  phone: optionalPhone,
  address: optionalText(SUPPLIER_ADDRESS_MAX_LENGTH, "address"),
});

export type ContactInput = z.input<typeof contactInput>;

export type ContactOption = { id: number; name: string; phone: string | null };

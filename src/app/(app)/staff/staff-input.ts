import { z } from "zod";
import {
  STAFF_ADDRESS_MAX_LENGTH,
  STAFF_DEPARTMENTS,
  STAFF_NAME_MAX_LENGTH,
  STAFF_QUALIFICATION_MAX_LENGTH,
} from "@/lib/staff";
import { parseNairaToKobo } from "@/lib/money";
import { nairaAmount, optionalPastDate, optionalPhone, optionalText, requiredPhone } from "@/lib/validation";

export const staffInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the staff member's name.")
    .max(STAFF_NAME_MAX_LENGTH, `Keep the name under ${STAFF_NAME_MAX_LENGTH} characters.`),
  phone: requiredPhone("Enter the staff member's phone number."),
  secondPhone: optionalPhone,
  address: z
    .string()
    .trim()
    .min(1, "Enter the staff member's address.")
    .max(STAFF_ADDRESS_MAX_LENGTH, `Keep the address under ${STAFF_ADDRESS_MAX_LENGTH} characters.`),
  qualification: optionalText(STAFF_QUALIFICATION_MAX_LENGTH, "qualification"),
  dateOfBirth: optionalPastDate("date of birth"),
  guarantorName: optionalText(STAFF_NAME_MAX_LENGTH, "guarantor's name"),
  guarantorAddress: optionalText(STAFF_ADDRESS_MAX_LENGTH, "guarantor's address"),
  guarantorPhone: optionalPhone,
  department: z.string().pipe(z.enum(STAFF_DEPARTMENTS, "Choose the staff member's department.")),
  loan: z
    .string()
    .trim()
    .transform((value, context) => {
      if (!value) return 0;
      const loanKobo = parseNairaToKobo(value);
      if (loanKobo === null) {
        context.addIssue({ code: "custom", message: "Enter a loan amount like 50,000.00, or leave it empty." });
        return z.NEVER;
      }
      return loanKobo;
    }),
  salary: nairaAmount("Enter a salary like 150,000.00."),
});

export type StaffInput = z.input<typeof staffInput>;

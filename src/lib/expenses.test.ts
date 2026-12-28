import { describe, expect, it } from "vitest";
import {
  expenseTotalKobo,
  expenseTypeLabel,
  formatExpenseReference,
  parseExpenseQuantity,
} from "./expenses";

describe("expenses helpers", () => {
  it("parses valid positive quantities including decimals", () => {
    expect(parseExpenseQuantity("1")).toBe(1);
    expect(parseExpenseQuantity("2.5")).toBe(2.5);
    expect(parseExpenseQuantity("1,000.25")).toBe(1000.25);
  });

  it("rejects invalid or out-of-range quantities", () => {
    expect(parseExpenseQuantity("0")).toBeNull();
    expect(parseExpenseQuantity("-3")).toBeNull();
    expect(parseExpenseQuantity("abc")).toBeNull();
    expect(parseExpenseQuantity("1.2345")).toBeNull();
    expect(parseExpenseQuantity("1000001")).toBeNull();
  });

  it("calculates totals in kobo rounded to nearest kobo", () => {
    expect(expenseTotalKobo(3, 100_000)).toBe(300_000);
    expect(expenseTotalKobo(2.5, 100_050)).toBe(250_125);
    expect(expenseTotalKobo(1.333, 100)).toBe(133);
  });

  it("formats expense type labels and references", () => {
    expect(expenseTypeLabel("security_fees")).toBe("Security fees");
    expect(expenseTypeLabel("pr")).toBe("PR");
    expect(expenseTypeLabel("custom_type")).toBe("custom_type");
    expect(formatExpenseReference(7)).toBe("EXP-0007");
    expect(formatExpenseReference(12345)).toBe("EXP-12345");
  });
});

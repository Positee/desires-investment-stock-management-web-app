import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ role: "staff", transaction: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/db", () => ({ db: { transaction: mocks.transaction } }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ id: "user-1", role: mocks.role }) }));

import { createExpense, voidExpense } from "@/app/(app)/expenses/actions";
import { calculateExpenseTotal, listExpenseTypes, parseExpenseQuantity } from "./expenses";

const fuel = {
  idempotencyKey: "3f0f8a52-6c1e-4d0b-9a55-2f1f5f0a7c11",
  expenseDate: "2026-12-24",
  expenseType: "fuel",
  recipient: "  Total Ikorodu ",
  description: "",
  quantity: "2.5",
  rate: "1,000.50",
};

function setUpRows(rows: unknown[]) {
  const writes: Record<string, unknown>[] = [];
  const query = { onConflictDoNothing: () => query, where: () => query, returning: async () => rows };
  const write = (values: Record<string, unknown>) => {
    writes.push(values);
    return query;
  };
  const tx = { insert: () => ({ values: write }), update: () => ({ set: write }) };
  mocks.transaction.mockImplementation((run: (executor: typeof tx) => unknown) => run(tx));
  return writes;
}

beforeEach(() => {
  mocks.role = "staff";
  mocks.transaction.mockReset();
});

describe("expense quantities and totals", () => {
  it.each([
    ["1", 1],
    ["2.5", 2.5],
    ["1,000.125", 1000.125],
  ])("reads %j", (typed, quantity) => {
    expect(parseExpenseQuantity(typed)).toBe(quantity);
  });

  it.each(["", "0", "0.000", "-3", "abc", "1.2345", "1000001"])("refuses %j", (typed) => {
    expect(parseExpenseQuantity(typed)).toBeNull();
  });

  it("multiplies exactly and rounds half a kobo up", () => {
    expect(calculateExpenseTotal(3, 100_000)).toBe(300_000);
    expect(calculateExpenseTotal(2.5, 100_050)).toBe(250_125);
    expect(calculateExpenseTotal(1.005, 100)).toBe(101);
    expect(calculateExpenseTotal(1.333, 100)).toBe(133);
  });

  it("keeps salary and loan payments from staff", () => {
    expect(listExpenseTypes(true)).toEqual(expect.arrayContaining(["salary", "loan"]));
    expect(listExpenseTypes(false)).not.toContain("salary");
    expect(listExpenseTypes(false)).not.toContain("loan");
  });
});

describe("createExpense", () => {
  it("lets staff record an expense, with the total worked out on the server", async () => {
    const writes = setUpRows([{ id: 7 }]);

    expect(await createExpense(fuel)).toEqual({ ok: true, data: null });
    expect(writes).toMatchObject([
      { recipient: "Total Ikorodu", description: null, quantity: 2.5, rateKobo: 100_050, totalKobo: 250_125 },
      { action: "expense.created", entityId: "7", changes: { totalKobo: 250_125 } },
    ]);
  });

  it("accepts a retry without recording or auditing it twice", async () => {
    const writes = setUpRows([]);

    expect(await createExpense(fuel)).toEqual({ ok: true, data: null });
    expect(writes).toHaveLength(1);
  });

  it.each(["salary", "loan"])("refuses a %s payment from staff", async (expenseType) => {
    expect(await createExpense({ ...fuel, expenseType })).toMatchObject({
      ok: false,
      fieldErrors: { expenseType: expect.stringContaining("Only a super admin") },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("lets a super admin record a salary payment", async () => {
    mocks.role = "super_admin";
    setUpRows([{ id: 7 }]);

    expect(await createExpense({ ...fuel, expenseType: "salary" })).toMatchObject({ ok: true });
  });

  it.each([
    ["expenseDate", { expenseDate: "2999-01-01" }],
    ["expenseType", { expenseType: "" }],
    ["recipient", { recipient: " " }],
    ["quantity", { quantity: "0" }],
    ["rate", { rate: "0" }],
    ["rate", { rate: "0.01", quantity: "0.1" }],
    ["rate", { rate: "90,000,000,000,000", quantity: "1,000,000" }],
  ])("points at the %s when it's wrong", async (field, change) => {
    expect(await createExpense({ ...fuel, ...change })).toMatchObject({
      ok: false,
      fieldErrors: { [field]: expect.any(String) },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe("voidExpense", () => {
  beforeEach(() => {
    mocks.role = "super_admin";
  });

  it("keeps the expense, marked as voided with who and why", async () => {
    const writes = setUpRows([{ recipient: "Total Ikorodu", totalKobo: 250_125 }]);

    expect(await voidExpense(7, "Entered twice")).toEqual({ ok: true, data: null });
    expect(writes).toMatchObject([
      { voidedAt: expect.any(Date), voidedById: "user-1", voidReason: "Entered twice" },
      { action: "expense.voided", entityId: "7", changes: { totalKobo: 250_125, reason: "Entered twice" } },
    ]);
  });

  it("refuses an expense that was already voided", async () => {
    const writes = setUpRows([]);

    expect(await voidExpense(7, "Entered twice")).toMatchObject({ ok: false });
    expect(writes).toHaveLength(1);
  });

  it("asks for a reason", async () => {
    expect(await voidExpense(7, " ")).toMatchObject({ ok: false, error: "Enter a reason." });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

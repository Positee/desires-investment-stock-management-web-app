import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ role: "staff", transaction: vi.fn(), select: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/db", () => ({ db: { transaction: mocks.transaction, select: mocks.select } }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ id: "user-1", role: mocks.role }) }));

import { createExpenses, voidExpense, type ExpensesInput } from "@/app/(app)/expenses/actions";
import { getExpensesPage } from "@/app/(app)/expenses/queries";
import { calculateExpenseTotal, listExpenseTypes, NOT_STAFF, parseExpenseQuantity } from "./expenses";

type Line = ExpensesInput["lines"][number];
type Row = Record<string, unknown>;

const lineKey = (number: number) => `3f0f8a52-6c1e-4d0b-9a55-${String(number).padStart(12, "0")}`;

const fuel: Line = {
  idempotencyKey: lineKey(1),
  expenseType: "fuel",
  description: "",
  quantity: "2.5",
  rate: "1,000.50",
  borrower: "",
};

const loan: Line = { ...fuel, expenseType: "loan", quantity: "1", rate: "20,000", borrower: "4" };

const withLines = (...lines: Line[]): ExpensesInput => ({
  expenseDate: "2026-12-24",
  recipient: "  Total Ikorodu ",
  lines,
});

const farmList = (items: [description: string, rate: string, quantity: string][]): ExpensesInput => ({
  expenseDate: "2026-12-24",
  recipient: "",
  lines: items.map(([description, rate, quantity], index) => ({
    ...fuel,
    idempotencyKey: lineKey(index + 1),
    expenseType: "farm_supplies",
    description,
    rate,
    quantity,
  })),
});

function setUpDatabase({ staff = [], voided = [], isRetry = false }: { staff?: Row[]; voided?: Row[]; isRetry?: boolean } = {}) {
  const writes: unknown[] = [];
  const rowsQuery = (rows: Row[]) => {
    const query = {
      from: () => query,
      where: () => query,
      orderBy: () => query,
      for: async () => rows,
      onConflictDoNothing: () => query,
      returning: async () => rows,
    };
    return query;
  };
  const tx = {
    select: () => rowsQuery(staff),
    insert: () => ({
      values: (values: Row | Row[]) => {
        writes.push(values);
        const saved = Array.isArray(values) && !isRetry ? values : [];
        return rowsQuery(saved.map(({ idempotencyKey }, index) => ({ id: index + 7, idempotencyKey })));
      },
    }),
    update: () => ({
      set: (values: Row) => {
        writes.push(values);
        return rowsQuery(voided);
      },
    }),
  };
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

describe("createExpenses", () => {
  it("lets staff record an expense, with the total worked out on the server", async () => {
    const writes = setUpDatabase();

    expect(await createExpenses(withLines(fuel))).toEqual({ ok: true, data: null });
    expect(writes).toMatchObject([
      [{ recipient: "Total Ikorodu", description: null, quantity: 2.5, rateKobo: 100_050, totalKobo: 250_125 }],
      { action: "expense.created", entityId: "7", changes: { totalKobo: 250_125 } },
    ]);
  });

  it.each([
    [
      12_570_000,
      farmList([
        ["Gas 12kg", "19,200", "1"],
        ["Dragon", "5,500", "4"],
        ["DD force", "13,500", "2"],
        ["Vinkokill (1 litre)", "22,000", "1"],
        ["Egg offloader", "1,000", "1"],
        ["D-oxygen", "7,500", "3"],
        ["Wood shavings", "300", "40"],
      ]),
    ],
    [
      10_060_000,
      farmList([
        ["Viramix", "1,200", "10"],
        ["Doxygen", "8,700", "7"],
        ["Vitamino trace oral", "7,000", "3"],
        ["Ascorbic acid", "4,500", "1"],
        ["Egg offloader", "1,400", "1"],
        ["Wipes", "800", "1"],
      ]),
    ],
  ])("saves a farm list without a recipient, adding up to %i kobo", async (expectedKobo, input) => {
    const writes = setUpDatabase();

    expect(await createExpenses(input)).toMatchObject({ ok: true });
    const [rows, ...audits] = writes as [{ recipient: null; totalKobo: number }[], ...unknown[]];
    expect(rows.reduce((total, { totalKobo }) => total + totalKobo, 0)).toBe(expectedKobo);
    expect(rows.every(({ recipient }) => recipient === null)).toBe(true);
    expect(audits).toHaveLength(input.lines.length);
  });

  it.each(["salary", "loan"])("refuses a %s payment from staff", async (expenseType) => {
    expect(await createExpenses(withLines(fuel, { ...loan, idempotencyKey: lineKey(2), expenseType }))).toMatchObject({
      ok: false,
      fieldErrors: { "lines.1.expenseType": expect.stringContaining("Only a super admin") },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses the same item sent twice in one list", async () => {
    expect(await createExpenses(withLines(fuel, fuel))).toMatchObject({ ok: false });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it.each([
    ["expenseDate", { ...withLines(fuel), expenseDate: "2999-01-01" }],
    ["recipient", { ...withLines({ ...fuel, expenseType: "salary", description: "December" }), recipient: "" }],
    ["recipient", { ...withLines({ ...loan, borrower: NOT_STAFF, description: "Advance" }), recipient: "" }],
    ["lines.0.description", { ...withLines(fuel), recipient: " " }],
    ["lines.0.expenseType", withLines({ ...fuel, expenseType: "" })],
    ["lines.0.quantity", withLines({ ...fuel, quantity: "0" })],
    ["lines.0.rate", withLines({ ...fuel, rate: "0" })],
    ["lines.0.rate", withLines({ ...fuel, rate: "0.01", quantity: "0.1" })],
    ["lines.0.rate", withLines({ ...fuel, rate: "90,000,000,000,000", quantity: "1,000,000" })],
    ["lines.0.borrower", withLines({ ...loan, borrower: "" })],
  ])("points at %s when it's wrong", async (field, input) => {
    expect(await createExpenses(input)).toMatchObject({ ok: false, fieldErrors: { [field]: expect.any(String) } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe("getExpensesPage", () => {
  function setUpConditions() {
    const conditions: SQL[] = [];
    mocks.select.mockImplementation(() => {
      const query = Object.assign(Promise.resolve([{ totalExpenses: 0, spentKobo: 0 }]), {
        from: () => query,
        innerJoin: () => query,
        where: (condition: SQL) => {
          conditions.push(condition);
          return query;
        },
        orderBy: () => query,
        limit: () => query,
        offset: () => query,
      });
      return query;
    });
    return conditions;
  }

  it.each([
    ["hides salary and loan payments from staff in the rows, the count and the total", false],
    ["shows salary and loan payments to a super admin", true],
  ])("%s", async (_name, canSeeStaffPay) => {
    const conditions = setUpConditions();

    await getExpensesPage({ from: "2026-12-01", to: "2026-12-31" }, canSeeStaffPay, 1);
    expect(conditions).toHaveLength(3);
    for (const condition of conditions) {
      const { params } = new PgDialect().sqlToQuery(condition);
      expect(params).toContain("fuel");
      expect(params.includes("salary")).toBe(canSeeStaffPay);
      expect(params.includes("loan")).toBe(canSeeStaffPay);
    }
  });
});

describe("staff loans", () => {
  beforeEach(() => {
    mocks.role = "super_admin";
  });

  it("adds every loan on the list to the staff record once, with one audit entry", async () => {
    const writes = setUpDatabase({ staff: [{ id: 4, name: "Ada", loanKobo: 500_000 }] });

    expect(await createExpenses(withLines(loan, { ...loan, idempotencyKey: lineKey(2), rate: "5,000" }))).toMatchObject({
      ok: true,
    });
    expect(writes[0]).toMatchObject([
      { recipient: "Ada", staffId: 4, totalKobo: 2_000_000 },
      { recipient: "Ada", staffId: 4, totalKobo: 500_000 },
    ]);
    expect(writes.slice(3)).toMatchObject([
      { loanKobo: 3_000_000 },
      { action: "staff.updated", entityId: "4", changes: { loanKobo: { from: 500_000, to: 3_000_000 } } },
    ]);
  });

  it("adds and audits nothing when a saved list is sent again", async () => {
    const writes = setUpDatabase({ staff: [{ id: 4, name: "Ada", loanKobo: 2_500_000 }], isRetry: true });

    expect(await createExpenses(withLines(loan))).toEqual({ ok: true, data: null });
    expect(writes).toHaveLength(1);
  });

  it("leaves staff records alone for a salary or a loan to someone else", async () => {
    const writes = setUpDatabase();

    expect(
      await createExpenses(
        withLines({ ...loan, borrower: NOT_STAFF }, { ...loan, idempotencyKey: lineKey(2), expenseType: "salary" }),
      ),
    ).toMatchObject({ ok: true });
    expect(writes[0]).toMatchObject([{ staffId: null }, { staffId: null }]);
    expect(writes).toHaveLength(3);
  });

  it("saves nothing when the staff record is gone", async () => {
    const writes = setUpDatabase();

    expect(await createExpenses(withLines(loan))).toMatchObject({ ok: false });
    expect(writes).toHaveLength(0);
  });
});

describe("voidExpense", () => {
  const voided = { recipient: "Total Ikorodu", description: null, totalKobo: 250_125, staffId: null };

  beforeEach(() => {
    mocks.role = "super_admin";
  });

  it("keeps the expense, marked as voided with who and why", async () => {
    const writes = setUpDatabase({ voided: [voided] });

    expect(await voidExpense(7, "Entered twice")).toEqual({ ok: true, data: null });
    expect(writes).toMatchObject([
      { voidedAt: expect.any(Date), voidedById: "user-1", voidReason: "Entered twice" },
      { action: "expense.voided", entityId: "7", changes: { totalKobo: 250_125, reason: "Entered twice" } },
    ]);
  });

  it("takes a staff loan off their record again", async () => {
    const writes = setUpDatabase({
      voided: [{ ...voided, staffId: 4 }],
      staff: [{ name: "Ada", loanKobo: 300_000 }],
    });

    expect(await voidExpense(7, "Entered twice")).toMatchObject({ ok: true });
    expect(writes.slice(2)).toMatchObject([
      { loanKobo: 49_875 },
      { action: "staff.updated", entityId: "4", changes: { loanKobo: { from: 300_000, to: 49_875 } } },
    ]);
  });

  it("refuses when they already owe less than the loan", async () => {
    setUpDatabase({ voided: [{ ...voided, staffId: 4 }], staff: [{ name: "Ada", loanKobo: 100_000 }] });

    expect(await voidExpense(7, "Entered twice")).toMatchObject({
      ok: false,
      error: expect.stringContaining("Ada owes ₦1,000.00"),
    });
  });

  it("refuses an expense that was already voided", async () => {
    const writes = setUpDatabase();

    expect(await voidExpense(7, "Entered twice")).toMatchObject({ ok: false });
    expect(writes).toHaveLength(1);
  });

  it("asks for a reason", async () => {
    expect(await voidExpense(7, " ")).toMatchObject({ ok: false, error: "Enter a reason." });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

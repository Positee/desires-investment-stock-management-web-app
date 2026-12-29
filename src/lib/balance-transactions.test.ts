import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ transaction: vi.fn(), refresh: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: mocks.refresh }));
vi.mock("@/db", () => ({ db: { transaction: mocks.transaction, select: () => queryReturning([]) } }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ id: "user-1", role: "super_admin" }) }));

import { setCustomerArchived, writeOffCustomerBalance } from "@/app/(app)/customers/actions";
import { editProductStock, updateProduct } from "@/app/(app)/products/actions";
import { clearPurchaseCredit, createPurchase, recordPurchasePayment } from "@/app/(app)/purchases/actions";
import { clearSaleCredit, recordSalePayment } from "@/app/(app)/sales/actions";
import { saveStaffRecord } from "@/app/(app)/staff/actions";
import { setSupplierArchived } from "@/app/(app)/suppliers/actions";

const writes: { kind: "insert" | "update"; values: Record<string, unknown> }[] = [];

function queryReturning(rows: unknown[]) {
  const query: Record<string, unknown> = {
    then: (resolve: (value: unknown[]) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(rows).then(resolve, reject),
  };
  for (const method of ["from", "where", "for", "orderBy", "limit", "returning"]) query[method] = () => query;
  return query;
}

function setUpDatabase(...results: unknown[][]) {
  const remaining = [...results];
  const recordWrite = (kind: "insert" | "update") => (values: Record<string, unknown>) => {
    writes.push({ kind, values });
    return queryReturning([{ id: 1 }]);
  };
  const tx = {
    select: () => {
      const rows = remaining.shift();
      if (!rows) throw new Error("The action read more than the test set up.");
      return queryReturning(rows);
    },
    insert: () => ({ values: recordWrite("insert") }),
    update: () => ({ set: recordWrite("update") }),
  };
  mocks.transaction.mockImplementation((run: (executor: typeof tx) => unknown) => run(tx));
}

const payment = {
  idempotencyKey: "3f0f8a52-6c1e-4d0b-9a55-2f1f5f0a7c11",
  expectedAmountDueKobo: 60_000,
  amount: "500",
};
const record = {
  totalKobo: 100_000,
  amountPaidKobo: 40_000,
  amountDueKobo: 60_000,
  writtenOffKobo: 0,
  creditKobo: 0,
};

beforeEach(() => {
  writes.length = 0;
  mocks.transaction.mockReset();
  mocks.refresh.mockReset();
});

describe.each([
  { name: "sale", idField: "saleId", recordPayment: recordSalePayment },
  { name: "purchase", idField: "purchaseId", recordPayment: recordPurchasePayment },
])("paying for a $name", ({ idField, recordPayment }) => {
  it("saves the payment, the new balance and an audit entry", async () => {
    setUpDatabase([record], []);

    expect(await recordPayment(1, payment)).toMatchObject({ ok: true });
    expect(writes).toMatchObject([
      { kind: "insert", values: { [idField]: 1, kind: "payment", amountKobo: 50_000 } },
      { kind: "update", values: { amountPaidKobo: 90_000, amountDueKobo: 10_000, creditKobo: 0 } },
      { kind: "insert", values: { actorId: "user-1", entityId: "1" } },
    ]);
  });

  it("keeps the extra as credit", async () => {
    setUpDatabase([record], []);

    expect(await recordPayment(1, { ...payment, amount: "700" })).toMatchObject({ ok: true });
    expect(writes[1].values).toMatchObject({ amountPaidKobo: 110_000, amountDueKobo: 0, creditKobo: 10_000 });
  });

  it("refuses when the amount due has changed", async () => {
    setUpDatabase([{ ...record, amountPaidKobo: 50_000, amountDueKobo: 50_000 }], []);

    expect(await recordPayment(1, payment)).toMatchObject({
      ok: false,
      error: expect.stringContaining("The amount due changed"),
    });
    expect(writes).toEqual([]);
  });

  it("refuses when nothing is owed and leaves the page alone so the message stays visible", async () => {
    setUpDatabase([{ ...record, amountPaidKobo: 100_000, amountDueKobo: 0 }], []);

    expect(await recordPayment(1, payment)).toMatchObject({
      ok: false,
      error: expect.stringContaining("was not recorded"),
    });
    expect(writes).toEqual([]);
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("accepts a retry without paying twice", async () => {
    setUpDatabase([{ ...record, amountPaidKobo: 90_000, amountDueKobo: 10_000 }], [{ [idField]: 1, amountKobo: 50_000 }]);

    expect(await recordPayment(1, payment)).toMatchObject({ ok: true });
    expect(writes).toEqual([]);
  });

  it("refuses a reused key with a different amount", async () => {
    setUpDatabase([record], [{ [idField]: 1, amountKobo: 20_000 }]);

    expect(await recordPayment(1, payment)).toMatchObject({
      ok: false,
      error: expect.stringContaining("A different payment"),
    });
    expect(writes).toEqual([]);
  });
});

describe.each([
  { name: "sale", idField: "saleId", clearCredit: clearSaleCredit },
  { name: "purchase", idField: "purchaseId", clearCredit: clearPurchaseCredit },
])("clearing credit on a $name", ({ idField, clearCredit }) => {
  it("moves the credit to settled with the reason", async () => {
    setUpDatabase([{ creditKobo: 20_000, creditClearedKobo: 5_000 }]);

    expect(await clearCredit(1, 20_000, "Refunded in cash")).toMatchObject({ ok: true });
    const entry = writes.find(({ kind, values }) => kind === "insert" && idField in values);
    const update = writes.find(({ kind }) => kind === "update");
    expect(entry?.values).toMatchObject({ kind: "credit_cleared", amountKobo: 20_000, reason: "Refunded in cash" });
    expect(update?.values).toMatchObject({ creditKobo: 0, creditClearedKobo: 25_000 });
    expect(writes).toHaveLength(3);
  });

  it("refuses when the credit has changed", async () => {
    setUpDatabase([{ creditKobo: 10_000, creditClearedKobo: 0 }]);

    expect(await clearCredit(1, 20_000, "Refunded in cash")).toMatchObject({ ok: false });
    expect(writes).toEqual([]);
  });
});

describe("recording a purchase", () => {
  const purchase = {
    idempotencyKey: payment.idempotencyKey,
    supplierId: 5,
    purchaseDate: "2026-12-01",
    items: [
      { productId: 1, quantity: 10, unitPrice: "15,000.50" },
      { productId: 2, quantity: 5, unitPrice: "0" },
    ],
    transportRate: "100",
    amountPaid: "100,000",
  };

  it("keeps each unit price and works out the total from them", async () => {
    setUpDatabase(
      [{ name: "CF Feed", archivedAt: null }],
      [
        { id: 1, name: "Layer Mash", stockQuantity: 0, archivedAt: null },
        { id: 2, name: "Grower Mash", stockQuantity: 3, archivedAt: null },
      ],
    );

    expect(await createPurchase(purchase)).toMatchObject({ ok: true });
    expect(writes[0].values).toMatchObject({
      transportKobo: 150_000,
      totalKobo: 15_150_500,
      amountPaidKobo: 10_000_000,
      amountDueKobo: 5_150_500,
    });
    expect(writes[1].values).toEqual([
      { purchaseId: 1, productId: 1, quantity: 10, unitPriceKobo: 1_500_050 },
      { purchaseId: 1, productId: 2, quantity: 5, unitPriceKobo: 0 },
    ]);
  });

  it("refuses a missing price and a purchase worth nothing", async () => {
    const [item] = purchase.items;

    expect(await createPurchase({ ...purchase, items: [{ ...item, unitPrice: "" }] })).toMatchObject({
      ok: false,
      fieldErrors: { "items.0.unitPrice": expect.stringContaining("price for one") },
    });
    expect(await createPurchase({ ...purchase, items: [{ ...item, unitPrice: "0" }] })).toMatchObject({
      ok: false,
      fieldErrors: { items: expect.stringContaining("above ₦0") },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe("writing off a customer balance", () => {
  const unpaidSales = [
    { saleId: 4, amountKobo: 30_000 },
    { saleId: 9, amountKobo: 20_000 },
  ];

  it("records one entry for each unpaid sale", async () => {
    setUpDatabase([{ id: 1 }], unpaidSales);

    expect(await writeOffCustomerBalance(1, 50_000, "Business closed")).toMatchObject({ ok: true });
    expect(writes[0].values).toMatchObject(unpaidSales.map((sale) => ({ ...sale, kind: "write_off" })));
    expect(writes).toHaveLength(3);
  });

  it("refuses when what they owe has changed", async () => {
    setUpDatabase([{ id: 1 }], unpaidSales);

    expect(await writeOffCustomerBalance(1, 30_000, "Business closed")).toMatchObject({ ok: false });
    expect(writes).toEqual([]);
  });
});

describe("archiving", () => {
  it.each([
    { reason: "money is owed", balance: { amountDueKobo: 5_000, creditKobo: 0 } },
    { reason: "credit is held", balance: { amountDueKobo: 0, creditKobo: 5_000 } },
  ])("refuses a customer while $reason", async ({ balance }) => {
    setUpDatabase([{ archivedAt: null }], [balance]);

    expect(await setCustomerArchived(1, true)).toMatchObject({ ok: false });
    expect(writes).toEqual([]);
  });

  it("archives a settled customer", async () => {
    setUpDatabase([{ archivedAt: null }], [{ amountDueKobo: 0, creditKobo: 0 }]);

    expect(await setCustomerArchived(1, true)).toMatchObject({ ok: true });
    expect(writes).toHaveLength(2);
  });

  it("refuses the default supplier", async () => {
    setUpDatabase([{ archivedAt: null }], [{ amountDueKobo: 0, creditKobo: 0 }], [{ id: 1 }]);

    expect(await setSupplierArchived(1, true)).toMatchObject({
      ok: false,
      error: expect.stringContaining("default supplier"),
    });
    expect(writes).toEqual([]);
  });
});

describe("editing stock", () => {
  const input = { expectedStock: 40, newStock: "1,250", reason: "Stock count" };

  it("saves the new stock and an audit entry with the reason", async () => {
    setUpDatabase([{ stockQuantity: 40, packageType: "bag" }]);

    expect(await editProductStock(7, input)).toEqual({ ok: true, data: null });
    expect(writes).toMatchObject([
      { kind: "update", values: { stockQuantity: 1250 } },
      {
        kind: "insert",
        values: {
          actorId: "user-1",
          entityId: "7",
          changes: { stockQuantity: { from: 40, to: 1250 }, reason: "Stock count" },
        },
      },
    ]);
  });

  it("is refused when a sale or purchase changed the stock meanwhile", async () => {
    setUpDatabase([{ stockQuantity: 38, packageType: "bag" }]);

    expect(await editProductStock(7, input)).toMatchObject({ ok: false, error: expect.stringContaining("38 bags") });
    expect(writes).toEqual([]);
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("is refused for an archived product", async () => {
    setUpDatabase([{ stockQuantity: 40, packageType: "bag", archivedAt: new Date() }]);

    expect(await editProductStock(7, input)).toMatchObject({ ok: false, error: expect.stringContaining("archived") });
    expect(writes).toEqual([]);
  });

  it("locks the package type once there is stock, even with no purchase or sale", async () => {
    setUpDatabase([{ packageType: "bag", stockQuantity: 100 }]);

    expect(
      await updateProduct(7, {
        name: "Layer Mash",
        packageType: "carton",
        purchasePrice: "100",
        salesPrice: "200",
        picture: "keep",
      }),
    ).toMatchObject({ ok: false, fieldErrors: { packageType: expect.stringContaining("has stock") } });
    expect(writes).toEqual([]);
  });

  it.each(["", "-1", "2.5", "1,25", "2147483648"])("refuses %j as a stock count", async (newStock) => {
    expect(await editProductStock(7, { ...input, newStock })).toMatchObject({
      ok: false,
      fieldErrors: { newStock: expect.any(String) },
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe("editing a staff loan", () => {
  const input = {
    name: "Ade Bello",
    phone: "08031234567",
    address: "Ikorodu",
    dateOfBirth: "",
    department: "poultry",
    salary: "150,000",
    loan: "30,000",
  };

  it("saves the new loan when nobody else changed it", async () => {
    setUpDatabase([{ ...record, loanKobo: 5_000_000 }]);

    expect(await saveStaffRecord(3, input, 5_000_000)).toMatchObject({ ok: true });
    expect(writes[0]).toMatchObject({ kind: "update", values: { loanKobo: 3_000_000 } });
    expect(writes[1].values).toMatchObject({ changes: { loanKobo: { from: 5_000_000, to: 3_000_000 } } });
  });

  it("refuses when the loan changed while the form was open", async () => {
    setUpDatabase([{ ...record, loanKobo: 2_000_000 }]);

    expect(await saveStaffRecord(3, input, 5_000_000)).toMatchObject({
      ok: false,
      error: expect.stringContaining("The loan changed to ₦20,000.00"),
    });
    expect(writes).toEqual([]);
  });
});

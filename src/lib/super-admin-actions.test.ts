import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ role: "staff", transaction: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/db", () => ({ db: { transaction: mocks.transaction } }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ id: "user-1", role: mocks.role }) }));

import { setCustomerArchived, writeOffCustomerBalance } from "@/app/(app)/customers/actions";
import { voidExpense } from "@/app/(app)/expenses/actions";
import { editProductStock } from "@/app/(app)/products/actions";
import { clearPurchaseCredit, recordPurchasePayment } from "@/app/(app)/purchases/actions";
import { clearSaleCredit, recordSalePayment } from "@/app/(app)/sales/actions";
import { saveDefaultSupplier } from "@/app/(app)/settings/company/actions";
import { setSupplierArchived } from "@/app/(app)/suppliers/actions";

const payment = {
  idempotencyKey: "3f0f8a52-6c1e-4d0b-9a55-2f1f5f0a7c11",
  expectedAmountDueKobo: 100_000,
  amount: "500",
};

const actions = {
  recordSalePayment: () => recordSalePayment(1, payment),
  recordPurchasePayment: () => recordPurchasePayment(1, payment),
  clearSaleCredit: () => clearSaleCredit(1, 100, "Refunded"),
  clearPurchaseCredit: () => clearPurchaseCredit(1, 100, "Refunded"),
  writeOffCustomerBalance: () => writeOffCustomerBalance(1, 100, "Business closed"),
  voidExpense: () => voidExpense(1, "Entered twice"),
  editProductStock: () => editProductStock(1, { expectedStock: 5, newStock: "8", reason: "Stock count" }),
  setCustomerArchived: () => setCustomerArchived(1, true),
  setSupplierArchived: () => setSupplierArchived(1, true),
  saveDefaultSupplier: () => saveDefaultSupplier(1),
};

beforeEach(() => {
  mocks.transaction.mockReset().mockResolvedValue(true);
});

describe("super admin actions", () => {
  it.each(Object.entries(actions))("%s is refused for staff before touching the database", async (_name, run) => {
    mocks.role = "staff";

    expect(await run()).toMatchObject({ ok: false, error: expect.stringContaining("Only a super admin") });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it.each(Object.entries(actions))("%s runs for a super admin", async (_name, run) => {
    mocks.role = "super_admin";

    expect(await run()).toMatchObject({ ok: true });
    expect(mocks.transaction).toHaveBeenCalledOnce();
  });

  it("asks for a reason before clearing credit or writing off a balance", async () => {
    mocks.role = "super_admin";

    expect(await clearSaleCredit(1, 100, " ")).toMatchObject({ ok: false, error: "Enter a reason." });
    expect(await clearPurchaseCredit(1, 100, " ")).toMatchObject({ ok: false, error: "Enter a reason." });
    expect(await writeOffCustomerBalance(1, 100, " ")).toMatchObject({ ok: false, error: "Enter a reason." });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses a payment of nothing", async () => {
    mocks.role = "super_admin";

    expect(await recordSalePayment(1, { ...payment, amount: "0" })).toMatchObject({ ok: false });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

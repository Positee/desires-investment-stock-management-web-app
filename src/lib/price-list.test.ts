import { beforeEach, describe, expect, it, vi } from "vitest";

const queries = vi.hoisted(() => ({
  getPriceList: vi.fn(async () => [{ id: 1, priceKobo: 2_000_000 }]),
  getSupplierPriceList: vi.fn(async () => [{ id: 1, priceKobo: 1_800_000 }]),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/app/(app)/products/queries", () => queries);
vi.mock("@/app/(app)/suppliers/queries", () => ({
  getSupplier: async () => ({ id: 5, name: "CF Feed", address: null, phone: null, email: null, logoUpdatedAt: null }),
}));
vi.mock("@/app/(app)/settings/company/queries", () => ({
  getDefaultSupplierId: async () => 5,
  getCompanyDetails: async () => ({ companyName: "Desires Investment Limited" }),
}));

import { loadPriceList } from "@/app/(app)/products/price-list/load-price-list";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("loadPriceList", () => {
  it("gives staff selling prices even when they ask for the supplier list", async () => {
    expect(await loadPriceList("staff", "supplier")).toMatchObject({
      supplier: null,
      isSupplierList: false,
      products: [{ priceKobo: 2_000_000 }],
    });
    expect(queries.getSupplierPriceList).not.toHaveBeenCalled();
  });

  it("opens on the supplier list for super admins and lets them switch", async () => {
    expect(await loadPriceList("super_admin", undefined)).toMatchObject({
      isSupplierList: true,
      products: [{ priceKobo: 1_800_000 }],
    });
    expect(await loadPriceList("super_admin", "selling")).toMatchObject({ isSupplierList: false });
  });
});

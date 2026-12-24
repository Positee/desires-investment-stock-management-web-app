import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ role: "staff", results: [] as unknown[][] }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ id: "user-1", role: mocks.role }) }));
vi.mock("@/db", () => ({
  db: {
    select: () => {
      const rows = mocks.results.shift() ?? [];
      const query: Record<string, unknown> = {
        then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(rows).then(resolve),
      };
      for (const method of ["from", "innerJoin", "where", "orderBy"]) query[method] = () => query;
      return query;
    },
  },
}));

import { GET } from "@/app/api/purchases/[id]/order/route";

const purchase = {
  id: 4,
  purchaseDate: "2026-12-24",
  supplierName: "CF Feed",
  status: "completed",
  transportKobo: 0,
  totalKobo: 13_500_500,
  amountPaidKobo: 13_500_500,
  amountDueKobo: 0,
  creditKobo: 0,
  creditClearedKobo: 0,
};
const item = { id: 1, productId: 1, productName: "Layer Mash", packageType: "bag", quantity: 10 };

async function exportOrder(role: string, unitPriceKobo: number | null) {
  mocks.role = role;
  mocks.results = [[purchase], [{ ...item, unitPriceKobo }]];
  const request = new NextRequest("http://localhost/api/purchases/4/order?format=csv");
  return (await GET(request, { params: Promise.resolve({ id: "4" }) })).text();
}

beforeEach(() => {
  mocks.results = [];
});

describe("purchase order export", () => {
  it("shows unit prices to a super admin", async () => {
    const csv = await exportOrder("super_admin", 1_350_050);
    expect(csv).toContain('"Unit price (NGN)"');
    expect(csv).toContain('"Layer Mash",13500.50,10,"bag",135005.00');
  });

  it("never sends unit prices to staff", async () => {
    const csv = await exportOrder("staff", 1_350_050);
    expect(csv).not.toContain("Unit price");
    expect(csv).not.toContain("13500.50");
    expect(csv).toContain('"Layer Mash",10,"bag",');
  });

  it("leaves prices off purchases saved without them", async () => {
    expect(await exportOrder("super_admin", null)).not.toContain("Unit price");
  });
});

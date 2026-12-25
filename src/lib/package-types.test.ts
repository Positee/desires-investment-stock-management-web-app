import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ transaction: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/db", () => ({ db: { transaction: mocks.transaction } }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ id: "user-1", role: "staff" }) }));

import { createPackageType } from "@/app/(app)/products/actions";

beforeEach(() => {
  mocks.transaction.mockReset().mockResolvedValue(undefined);
});

describe("createPackageType", () => {
  it.each([
    ["  Tray ", "tray"],
    ["Plastic   Box", "plastic box"],
    ["25kg bag", "25kg bag"],
    ["Glass", "glass"],
  ])("lets staff add %j as %j", async (typed, name) => {
    expect(await createPackageType({ name: typed })).toEqual({ ok: true, data: { name } });
  });

  it.each([
    [" ", "Enter the package type."],
    ["Bags", "Type the name for one, like tray instead of trays."],
    ["bag (50kg)", "Use letters and numbers, ending with a letter, like tray or 25kg bag."],
  ])("refuses %j before touching the database", async (typed, message) => {
    expect(await createPackageType({ name: typed })).toMatchObject({ ok: false, fieldErrors: { name: message } });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

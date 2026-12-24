import { describe, expect, it } from "vitest";
import { splitBalance } from "./balances";

describe("splitBalance", () => {
  it("leaves the unpaid part as due", () => {
    expect(splitBalance(100_000, 40_000)).toEqual({ amountDueKobo: 60_000, creditKobo: 0 });
  });

  it("turns anything paid over the total into credit", () => {
    expect(splitBalance(100_000, 130_000)).toEqual({ amountDueKobo: 0, creditKobo: 30_000 });
  });

  it("leaves nothing on either side when it is settled exactly", () => {
    expect(splitBalance(100_000, 100_000)).toEqual({ amountDueKobo: 0, creditKobo: 0 });
  });
});

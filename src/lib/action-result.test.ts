import { describe, expect, it } from "vitest";
import { withoutFieldErrors } from "./action-result";

describe("withoutFieldErrors", () => {
  it("removes only the named fields and leaves the original alone", () => {
    const errors = { amountPaid: "Enter the amount paid.", discountPercent: "Too high.", customerId: "Choose a customer." };

    expect(withoutFieldErrors(errors, "amountPaid", "discountPercent")).toEqual({ customerId: "Choose a customer." });
    expect(Object.keys(errors)).toHaveLength(3);
  });
});

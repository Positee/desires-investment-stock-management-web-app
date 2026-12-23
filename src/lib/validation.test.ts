import { describe, expect, it } from "vitest";
import { optionalEmail, optionalPhone } from "./validation";

describe("optionalPhone", () => {
  it("treats an empty or missing phone as no phone", () => {
    expect(optionalPhone.parse("")).toBeNull();
    expect(optionalPhone.parse("   ")).toBeNull();
    expect(optionalPhone.parse(undefined)).toBeNull();
  });

  it("stores the number without spaces or brackets", () => {
    expect(optionalPhone.parse("0803 123 4567")).toBe("08031234567");
    expect(optionalPhone.parse("(0803) 123-4567")).toBe("08031234567");
  });

  it("rejects text that isn't a phone number", () => {
    expect(optionalPhone.safeParse("call Ada").success).toBe(false);
  });
});

describe("optionalEmail", () => {
  it("treats an empty email as no email and keeps a valid one", () => {
    expect(optionalEmail.parse("")).toBeNull();
    expect(optionalEmail.parse(" ada@agro.ng ")).toBe("ada@agro.ng");
  });

  it("rejects an email without a domain", () => {
    expect(optionalEmail.safeParse("ada@").success).toBe(false);
  });
});

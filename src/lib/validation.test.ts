import { describe, expect, it } from "vitest";
import { optionalEmail, optionalPhone, optionalPhoneList, requiredEmail, requiredPhone, transportRate } from "./validation";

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

describe("requiredPhone", () => {
  const phone = requiredPhone("Enter the customer's phone number.");

  it("saves every format as the same 11 digits", () => {
    expect(phone.parse("+234 803 123 4567")).toBe("08031234567");
    expect(optionalPhone.parse("2348031234567")).toBe("08031234567");
  });

  it("says whether the number is missing or wrong", () => {
    expect(phone.safeParse(" ").error?.issues[0].message).toBe("Enter the customer's phone number.");
    expect(phone.safeParse("080312345678").error?.issues[0].message).toBe("Enter 11 digits. This has 12.");
  });
});

describe("requiredEmail", () => {
  it("saves emails in lowercase so the same address can't be used twice", () => {
    expect(requiredEmail.parse(" Ada@Agro.NG ")).toBe("ada@agro.ng");
    expect(optionalEmail.parse("Ada@Agro.NG")).toBe("ada@agro.ng");
  });

  it("refuses an empty or incomplete email", () => {
    expect(requiredEmail.safeParse("").success).toBe(false);
    expect(requiredEmail.safeParse("ada@gmail").success).toBe(false);
  });
});

describe("optionalPhoneList", () => {
  it("keeps valid numbers as typed and refuses a wrong one", () => {
    expect(optionalPhoneList(120).parse("0701 393 3606, 0803 716 4233")).toBe("0701 393 3606, 0803 716 4233");
    expect(optionalPhoneList(120).parse("")).toBeNull();
    expect(optionalPhoneList(120).safeParse("0701 393 3606, 0803").success).toBe(false);
  });
});

describe("transportRate", () => {
  it("treats no transport charge as zero", () => {
    expect(transportRate.parse(null)).toBe(0);
  });

  it("reads a charge in naira", () => {
    expect(transportRate.parse("300")).toBe(30_000);
  });

  it.each(["", "0", "-5", "abc"])("refuses %j once a charge has been added", (value) => {
    expect(transportRate.safeParse(value).success).toBe(false);
  });
});

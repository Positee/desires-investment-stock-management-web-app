import { describe, expect, it } from "vitest";
import { findPhoneListProblem, parsePhone, toPhoneSearch } from "./phone";

describe("parsePhone", () => {
  it.each([
    "08031234567",
    "0803 123 4567",
    "(0803) 123-4567",
    "+2348031234567",
    "+234 (803) 123-4567",
    "2348031234567",
    "002348031234567",
    "+234 0803 123 4567",
    "\u202a+234 803 123 4567\u202c",
  ])("saves %s as the same 11 digits", (text) => {
    expect(parsePhone(text)).toEqual({ ok: true, phone: "08031234567" });
  });

  it.each(["070", "071", "080", "081", "090", "091"])("accepts numbers that start with %s", (prefix) => {
    expect(parsePhone(`${prefix}31234567`).ok).toBe(true);
  });

  it.each([
    ["0803123456", "Enter 11 digits. This has 10."],
    ["080312345678", "Enter 11 digits. This has 12."],
    ["+234803123456", "Enter 10 digits after 234. This has 9."],
    ["+23480312345678", "Enter 10 digits after 234. This has 11."],
    ["8031234567", "Start with 070, 071, 080, 081, 090, 091 or +234."],
    ["06031234567", "Start with 070, 071, 080, 081, 090, 091 or +234."],
    ["+447911123456", "Start with 070, 071, 080, 081, 090, 091 or +234."],
    ["0803 call me", "Use numbers only, like 0803 123 4567 or +234 803 123 4567."],
    ["", "Use numbers only, like 0803 123 4567 or +234 803 123 4567."],
  ])("refuses %s", (text, error) => {
    expect(parsePhone(text)).toMatchObject({ ok: false, error });
  });
});

describe("findPhoneListProblem", () => {
  it("accepts several numbers and names the one that is wrong", () => {
    expect(findPhoneListProblem("0701 393 3606, 0803 716 4233")).toBeUndefined();
    expect(findPhoneListProblem("0701 393 3606, 0803 716")).toBe("0803 716: Enter 11 digits. This has 7.");
  });

  it("refuses separators with no number", () => {
    expect(findPhoneListProblem(" , ")).toBe("Enter a phone number, or leave this empty.");
  });
});

describe("toPhoneSearch", () => {
  it("matches saved numbers from a full number in any format", () => {
    expect(toPhoneSearch("+234 803 123 4567")).toBe("08031234567");
    expect(toPhoneSearch("2348031234567")).toBe("08031234567");
  });

  it("keeps part of a number as typed", () => {
    expect(toPhoneSearch("803 123")).toBe("803123");
    expect(toPhoneSearch("2345")).toBe("2345");
    expect(toPhoneSearch("+234803")).toBe("0803");
  });

  it("ignores names and very short numbers", () => {
    expect(toPhoneSearch("Ada")).toBeNull();
    expect(toPhoneSearch("08")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  formatDocumentAmount,
  formatDocumentPrice,
  formatKobo,
  formatMoneyInput,
  parseNairaToKobo,
  parsePercentToBasisPoints,
} from "./money";

describe("parseNairaToKobo", () => {
  it.each([
    ["1500", 150_000],
    ["1,500.5", 150_050],
    ["1,500.05", 150_005],
    ["0.01", 1],
    [" 25000 ", 2_500_000],
    ["0", 0],
  ])("parses %j to %i kobo", (input, expected) => {
    expect(parseNairaToKobo(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1.234", "1.2.3", "₦100"])("rejects %j", (input) => {
    expect(parseNairaToKobo(input)).toBeNull();
  });
});

describe("parsePercentToBasisPoints", () => {
  it.each([
    ["0", 0],
    ["2.5", 250],
    ["12.75", 1275],
    ["100", 10_000],
  ])("parses %j to %i basis points", (input, expected) => {
    expect(parsePercentToBasisPoints(input)).toBe(expected);
  });

  it.each(["100.01", "150", "-1", "2.555", "five"])("rejects %j", (input) => {
    expect(parsePercentToBasisPoints(input)).toBeNull();
  });
});

describe("formatKobo", () => {
  it("formats kobo as naira with two decimals", () => {
    expect(formatKobo(150_050)).toBe("₦1,500.50");
  });
});

describe("printed amounts", () => {
  it("always shows kobo on totals", () => {
    expect(formatDocumentAmount(386_170_000)).toBe("3,861,700.00");
  });

  it("shows kobo on prices only when there is some", () => {
    expect(formatDocumentPrice(1_679_000)).toBe("16,790");
    expect(formatDocumentPrice(1_679_050)).toBe("16,790.50");
  });
});

describe("formatMoneyInput", () => {
  it.each([
    ["25000", "25,000"],
    ["1234567.5", "1,234,567.5"],
    ["1,2345", "12,345"],
    ["500.", "500."],
    ["", ""],
  ])("shows %s as %s", (typed, shown) => {
    expect(formatMoneyInput(typed)).toBe(shown);
  });

  it("stays readable as the same amount", () => {
    expect(parseNairaToKobo(formatMoneyInput("1234567.89"))).toBe(123_456_789);
  });
});

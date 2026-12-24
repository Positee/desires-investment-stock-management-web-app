import { describe, expect, it } from "vitest";
import { readReceiptPaper, receiptUrl } from "./receipts";

describe("readReceiptPaper", () => {
  it("falls back to A4 for a missing or unknown paper", () => {
    expect(readReceiptPaper(undefined)).toBe("a4");
    expect(readReceiptPaper("letter")).toBe("a4");
    expect(readReceiptPaper(["80mm"])).toBe("a4");
  });

  it("reads back the paper a receipt link asks for", () => {
    const params = new URL(receiptUrl(7, "58mm", true), "https://example.com").searchParams;
    expect(readReceiptPaper(params.get("paper") ?? undefined)).toBe("58mm");
    expect(params.get("print")).toBe("1");
  });
});

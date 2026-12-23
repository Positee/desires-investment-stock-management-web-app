import { describe, expect, it } from "vitest";
import { findEmailProblem } from "./email";

describe("findEmailProblem", () => {
  it.each(["ada@agro.ng", "ada.bello+shop@mail.example.com", " Ada@Agro.NG "])("accepts %s", (email) => {
    expect(findEmailProblem(email)).toBeUndefined();
  });

  it.each([
    "ada",
    "ada@",
    "ada@gmail",
    "@gmail.com",
    "ada bello@gmail.com",
    "ada@@gmail.com",
    "ada@gmail..com",
    ".ada@gmail.com",
    "ada.@gmail.com",
    "ada@-gmail.com",
    "ada@gmail.com,",
  ])("refuses %s", (email) => {
    expect(findEmailProblem(email)).toBe("Enter an email like name@example.com.");
  });

  it("refuses an email that is too long", () => {
    expect(findEmailProblem(`${"a".repeat(250)}@agro.ng`)).toBe("Keep the email under 254 characters.");
  });
});

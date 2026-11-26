import { describe, expect, it } from "vitest";
import { categoryLabel } from "./category-label";

describe("categoryLabel", () => {
  it("turns an enum value into a sentence-case label", () => {
    expect(categoryLabel("ACCOUNTS_PAYABLE")).toBe("Accounts payable");
    expect(categoryLabel("TAX_COMPLIANCE")).toBe("Tax compliance");
  });
});

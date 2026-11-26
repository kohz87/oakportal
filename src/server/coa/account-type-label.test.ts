import { describe, expect, it } from "vitest";
import { accountTypeLabel } from "./account-type-label";

describe("accountTypeLabel", () => {
  it("writes the type in sentence case", () => {
    expect(accountTypeLabel("ASSET")).toBe("Asset");
    expect(accountTypeLabel("EXPENSE")).toBe("Expense");
  });
});

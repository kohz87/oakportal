import { describe, expect, it } from "vitest";
import { duplicateStatusFor } from "./duplicate-status-for";

describe("duplicateStatusFor", () => {
  it("confirms a confirmed copy and rejects the other decisions", () => {
    expect(duplicateStatusFor("CONFIRM_DUPLICATE")).toBe("CONFIRMED");
    expect(duplicateStatusFor("REJECT_DUPLICATE")).toBe("REJECTED");
    expect(duplicateStatusFor("MARK_AS_NEW_VERSION")).toBe("REJECTED");
  });
});

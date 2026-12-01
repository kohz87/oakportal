import { describe, expect, it } from "vitest";
import { canReopen } from "./can-reopen";

describe("canReopen", () => {
  it("allows billed and waived lines only, not open or cancelled ones", () => {
    expect(canReopen("BILLED")).toBe(true);
    expect(canReopen("WAIVED")).toBe(true);
    expect(canReopen("CANCELLED")).toBe(false);
    expect(canReopen("OPEN")).toBe(false);
  });
});

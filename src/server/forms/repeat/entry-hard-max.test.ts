import { describe, expect, it } from "vitest";
import { ENTRY_HARD_MAX } from "./entry-hard-max";

describe("ENTRY_HARD_MAX", () => {
  it("caps repeating entries at 50", () => {
    expect(ENTRY_HARD_MAX).toBe(50);
  });
});

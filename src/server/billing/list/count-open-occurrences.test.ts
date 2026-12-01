import { describe, expect, it } from "vitest";
import { countOpenOccurrences } from "./count-open-occurrences";

describe("countOpenOccurrences", () => {
  it("counts open rows only", () => {
    const rows = ["OPEN", "OPEN", "CANCELLED", "WAIVED", "BILLED"].map((status) => ({ status }));
    expect(countOpenOccurrences(rows)).toBe(2);
    expect(countOpenOccurrences([])).toBe(0);
  });
});

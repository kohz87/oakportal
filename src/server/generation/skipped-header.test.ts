import { describe, expect, it } from "vitest";
import { skippedHeader } from "./skipped-header";

const read = (value: string) => JSON.parse(decodeURIComponent(value)) as string[][];

describe("skippedHeader", () => {
  it("carries the reason of a refusal, and only the code of the others", () => {
    const value = skippedHeader([
      { id: "d1", code: "refused", reason: "It is locked, so it can’t be printed." },
      { id: "d2", code: "no-pdf", reason: "It has no PDF yet." },
    ]);
    expect(read(value)).toEqual([["d1", "refused", "It is locked, so it can’t be printed."], ["d2", "no-pdf"]]);
  });

  it("stays short however many are left out", () => {
    const value = skippedHeader(Array.from({ length: 200 }, (_, index) => ({ id: "d" + index, code: "refused" as const, reason: "長".repeat(400) })));
    expect(value.length).toBeLessThanOrEqual(2000);
    expect(read(value)[0]).toEqual(["d0", "refused", "長".repeat(160) + "..."]);
  });
});

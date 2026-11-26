import { describe, expect, it } from "vitest";
import { exitCodeFor } from "../../../scripts/migration/verify/decide/exit-code-for";
import type { Finding } from "../../../scripts/migration/verify/types";

function finding(kind: Finding["kind"]): Finding {
  return { table: "Company", id: null, field: "x", kind, source: null, target: null, note: null };
}

describe("exitCodeFor", () => {
  it("is 0 with no findings or only extra rows", () => {
    expect(exitCodeFor([])).toBe(0);
    expect(exitCodeFor([finding("extra-in-target")])).toBe(0);
  });

  it("is 1 for a mismatch, a missing row or a check that could not run", () => {
    expect(exitCodeFor([finding("mismatch")])).toBe(1);
    expect(exitCodeFor([finding("missing-in-target")])).toBe(1);
    expect(exitCodeFor([finding("not-checked")])).toBe(1);
    expect(exitCodeFor([finding("no-report")])).toBe(1);
  });
});

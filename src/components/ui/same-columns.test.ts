import { describe, expect, it } from "vitest";
import { sameColumns } from "./same-columns";

describe("sameColumns", () => {
  it("is true for the same keys, whatever the widths and order", () => {
    expect(sameColumns({ a: 10, b: 90 }, { b: 50, a: 50 })).toBe(true);
  });

  it("is false when a column was added, removed or swapped", () => {
    expect(sameColumns({ a: 50, b: 50 }, { a: 30, b: 30, c: 40 })).toBe(false);
    expect(sameColumns({ a: 30, b: 30, c: 40 }, { a: 50, b: 50 })).toBe(false);
    expect(sameColumns({ a: 50, b: 50 }, { a: 50, c: 50 })).toBe(false);
  });
});

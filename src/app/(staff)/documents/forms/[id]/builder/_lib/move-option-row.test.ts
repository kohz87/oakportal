import { describe, expect, it } from "vitest";
import { moveOptionRow } from "./move-option-row";

const ROWS = ["a", "b", "c"];

describe("moveOptionRow", () => {
  it("moves down", () => {
    expect(moveOptionRow(ROWS, 0, 1)).toEqual(["b", "a", "c"]);
  });

  it("moves up", () => {
    expect(moveOptionRow(ROWS, 2, 1)).toEqual(["a", "c", "b"]);
  });

  it("out of range is a no-op", () => {
    expect(moveOptionRow(ROWS, 0, 5)).toEqual(ROWS);
    expect(moveOptionRow(ROWS, -1, 0)).toEqual(ROWS);
  });

  it("does not change its input", () => {
    const input = [...ROWS];
    moveOptionRow(input, 0, 2);
    expect(input).toEqual(ROWS);
  });
});

import { describe, expect, it } from "vitest";
import { showsAddedRow } from "./shows-added-row";

describe("showsAddedRow", () => {
  it("is on the last page, after the real rows", () => {
    expect(showsAddedRow(1, 50, 20)).toBe(true);
    expect(showsAddedRow(2, 50, 70)).toBe(true);
  });
  it("is not on an earlier page", () => {
    expect(showsAddedRow(1, 50, 70)).toBe(false);
  });
  it("is alone on the next page when the real rows fill their pages exactly", () => {
    expect(showsAddedRow(1, 50, 50)).toBe(false);
    expect(showsAddedRow(2, 50, 50)).toBe(true);
    expect(showsAddedRow(2, 50, 100)).toBe(false);
    expect(showsAddedRow(3, 50, 100)).toBe(true);
  });
  it("shows on page 1 when there are no real rows", () => {
    expect(showsAddedRow(1, 50, 0)).toBe(true);
  });
});

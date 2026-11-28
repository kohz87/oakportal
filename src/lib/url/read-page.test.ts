import { describe, expect, it } from "vitest";
import { readPage } from "./read-page";

describe("readPage", () => {
  it("reads whole numbers from 1 and falls back to 1", () => {
    expect(readPage("3")).toBe(3);
    expect(readPage(["2", "5"])).toBe(2);
    for (const bad of [undefined, "", "0", "-1", "2.5", "abc", "999999999"]) expect(readPage(bad)).toBe(1);
  });
});

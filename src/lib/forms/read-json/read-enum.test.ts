import { describe, expect, it } from "vitest";
import { readEnum } from "@/lib/forms/read-json/read-enum";

const LAYOUTS = ["list", "chips"] as const;

describe("readEnum", () => {
  it.each([
    ["missing", undefined],
    ["a number", 5],
    ["a boolean", true],
    ["an array", []],
    ["null", null],
    ["another case", "CHIPS"],
    ["a value with spaces", " chips"],
    ["a value not in the list", "grid"],
  ])("gives the fallback for %s", (_label, raw) => {
    expect(readEnum(raw, LAYOUTS, "list")).toBe("list");
  });

  it("returns a listed value as stored", () => {
    expect(readEnum("chips", LAYOUTS, "list")).toBe("chips");
    expect(readEnum("list", LAYOUTS, "chips")).toBe("list");
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the fallback for %j", (raw) => {
    expect(readEnum(raw, LAYOUTS, "list")).toBe("list");
  });
});

import { describe, expect, it } from "vitest";
import { scanTopLevelNumbers } from "@/server/migration-import/oakcloud-backup/scan-top-level-numbers";

describe("scanTopLevelNumbers", () => {
  it("returns the exact text of top-level numbers only", () => {
    const line = '{"a":350.00,"b":{"x":1.0},"c":"q,}\\"","d":[1.50],"e":-2.5e3,"f":null,"g":true}';
    const found = scanTopLevelNumbers(line, new Set(["a", "b", "c", "d", "e", "f", "g"]));
    expect([...found]).toStrictEqual([
      ["a", "350.00"],
      ["e", "-2.5e3"],
    ]);
  });

  it("ignores numbers that are not wanted", () => {
    expect(scanTopLevelNumbers('{"amount":12.50,"id":"x"}', new Set(["id"])).size).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import type { FieldSpec } from "./field-spec";
import { mergeFieldSpecs } from "./merge-field-specs";

function spec(key: string, source: FieldSpec["source"], type: FieldSpec["type"] = "text"): FieldSpec {
  return { key, label: key, type, choices: [], source };
}

describe("mergeFieldSpecs", () => {
  it("prefers a set type over a stored one over an inferred one, whatever the order", () => {
    const inferred = [spec("custom.x", "inferred")];
    const stored = [spec("custom.x", "stored", "date")];
    const set = [spec("custom.x", "set", "time")];
    expect(mergeFieldSpecs([inferred, stored, set])[0]?.source).toBe("set");
    expect(mergeFieldSpecs([set, stored, inferred])[0]?.source).toBe("set");
    expect(mergeFieldSpecs([inferred, stored])[0]?.source).toBe("stored");
    expect(mergeFieldSpecs([stored, inferred])[0]?.type).toBe("date");
  });

  it("keeps one spec per key, sorted by key", () => {
    const merged = mergeFieldSpecs([[spec("b", "set"), spec("a", "inferred")], [spec("a", "inferred"), spec("c", "stored")]]);
    expect(merged.map((item) => item.key)).toEqual(["a", "b", "c"]);
  });
});

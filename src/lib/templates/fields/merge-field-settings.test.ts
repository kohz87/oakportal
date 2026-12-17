import { describe, expect, it } from "vitest";
import { mergeFieldSettings } from "./merge-field-settings";

describe("mergeFieldSettings", () => {
  it("sets a type and its choices on the matching entry", () => {
    const result = mergeFieldSettings([{ key: "custom.agm_venue", source: "custom" }], [{ key: "custom.agm_venue", valueType: "choice", options: ["Hall", "Room"] }]);
    expect(result).toEqual([{ key: "custom.agm_venue", source: "custom", valueType: "choice", options: ["Hall", "Room"] }]);
  });

  it("clears a type set here and the choices with it", () => {
    const result = mergeFieldSettings([{ key: "custom.x", valueType: "date", options: [] }], [{ key: "custom.x", valueType: null, options: [] }]);
    expect(result).toEqual([{ key: "custom.x" }]);
  });

  it("appends an entry for a key with no entry", () => {
    const result = mergeFieldSettings([], [{ key: "custom.issue_price", valueType: "currency", options: [] }]);
    expect(result).toEqual([{ key: "custom.issue_price", valueType: "currency", options: [] }]);
  });

  it("keeps the other properties, including an app-made reference type", () => {
    const result = mergeFieldSettings([{ type: "field", key: "custom.agm_date" }], [{ key: "custom.agm_date", valueType: "date", options: [] }]);
    expect(result).toEqual([{ type: "field", key: "custom.agm_date", valueType: "date" }]);
  });
});

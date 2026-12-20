import { describe, expect, it } from "vitest";
import { repeatDropdownOptions } from "./repeat-dropdown-options";

describe("repeatDropdownOptions", () => {
  it("returns null for an ordinary dropdown", () => {
    expect(repeatDropdownOptions({}, { name: ["Ann"] })).toBeNull();
    expect(repeatDropdownOptions({ optionsFromRepeatFieldKey: "  " }, { name: ["Ann"] })).toBeNull();
  });

  it("builds options from plain names and lone strings", () => {
    expect(repeatDropdownOptions({ optionsFromRepeatFieldKey: "name" }, { name: [" Ann ", "Bo"] })).toEqual([
      { value: "new-person:0", label: "Ann" },
      { value: "new-person:1", label: "Bo" },
    ]);
    expect(repeatDropdownOptions({ optionsFromRepeatFieldKey: "name" }, { name: " Ann " })).toEqual([
      { value: "new-person:0", label: "Ann" },
    ]);
  });

  it("uses stored IDs when non-empty and falls back to new-person:index when blank", () => {
    expect(
      repeatDropdownOptions(
        { optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "rec_id" },
        { name: ["Ann", "Bo"], rec_id: ["p-1", ""] },
      ),
    ).toEqual([
      { value: "p-1", label: "Ann" },
      { value: "new-person:1", label: "Bo" },
    ]);
  });

  it("leaves out Corporate entries, entries failing role rows and blank names", () => {
    expect(
      repeatDropdownOptions(
        {
          optionsFromRepeatFieldKey: "name",
          optionsFromRepeatKindKey: "kind",
          optionsFromRepeatRoleKeys: ["roles"],
        },
        {
          name: ["Ann", "Bo Co", "Cy", "  "],
          kind: ["Individual", "Corporate", "Individual", "Individual"],
          roles: [["Director"], ["Shareholder"], [], ["Director"]],
        },
      ),
    ).toEqual([{ value: "new-person:0", label: "Ann" }]);
  });

  it("returns [] when no answers exist for the source key", () => {
    expect(repeatDropdownOptions({ optionsFromRepeatFieldKey: "name" }, {})).toEqual([]);
  });
});

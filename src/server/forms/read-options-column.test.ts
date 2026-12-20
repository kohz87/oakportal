// The options column read for the server: the choices, the record mapping and the preset. The readPresetOptions cases
// come from the old read-stored-choices test.
import { describe, expect, it } from "vitest";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { readPresetOptions } from "@/server/forms/read-preset-options";

describe("readOptionsColumn", () => {
  it("gives the choices as values for an imported array", () => {
    const options = readOptionsColumn([
      { label: "Main board", value: "MB" },
      { label: "Catalist", value: "CT" },
    ]);
    expect(options.choices).toEqual(["MB", "CT"]);
    expect(options.mapTo).toBeNull();
    expect(options.presetId).toBeNull();
  });

  it("reads Oakportal's own object with its mapping and preset", () => {
    expect(readOptionsColumn({ choices: ["A", "B"], mapTo: "company.name", presetId: "p1" })).toMatchObject({
      choices: ["A", "B"],
      mapTo: "company.name",
      presetId: "p1",
    });
  });

  it("drops a mapping that is not a known target", () => {
    expect(readOptionsColumn({ choices: ["A"], mapTo: "nope" }).mapTo).toBeNull();
    expect(readOptionsColumn({ choices: ["A"], mapTo: 5 }).mapTo).toBeNull();
  });

  it("keeps a valid mapping when the preset is not a string", () => {
    expect(readOptionsColumn({ choices: ["A"], mapTo: "contact.idNumber", presetId: 5 })).toMatchObject({
      mapTo: "contact.idNumber",
      presetId: null,
    });
  });

  it.each([null, undefined, "x", [], 42])("reads %j as no choices, no mapping and no preset", (raw) => {
    expect(readOptionsColumn(raw)).toEqual({ choices: [], entries: [], mapTo: null, presetId: null });
  });

  it("carries the new option keys in the entries", () => {
    const [entry] = readOptionsColumn([
      { label: "Main board", value: "MB", tooltipText: "Tip", allowTextInput: true, textInputLabel: "Specify" },
    ]).entries;
    expect(entry).toMatchObject({ value: "MB", tooltipText: "Tip", allowTextInput: true, textInputLabel: "Specify" });
    expect(entry.childSelectionMode).toBe("multiple");
  });
});

describe("readPresetOptions", () => {
  it("keeps the entries of an imported preset list, which are objects rather than texts", () => {
    const imported = [
      { label: "Singaporean", value: "SG" },
      { label: "Malaysian", value: "MY" },
    ];
    expect(readPresetOptions(imported)).toEqual(imported);
    expect(readPresetOptions(["A", " ", "B"])).toEqual(["A", "B"]);
  });
});

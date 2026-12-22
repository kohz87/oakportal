import { describe, expect, it } from "vitest";
import { readFieldSpecs } from "./read-field-specs";

describe("readFieldSpecs", () => {
  it("gives each key its type, in order of the keys", () => {
    const specs = readFieldSpecs(
      [
        { key: "custom.agm_date", type: "date" },
        { key: "custom.agm_venue", type: "text" },
      ],
      ["custom.agm_date", "custom.agm_venue", "custom.issue_price"],
    );
    expect(specs.map((spec) => spec.key)).toEqual(["custom.agm_date", "custom.agm_venue", "custom.issue_price"]);
    expect(specs[0]).toMatchObject({ type: "date", source: "stored" });
    expect(specs[1]).toMatchObject({ type: "text", source: "inferred" });
    expect(specs[2]).toMatchObject({ type: "currency", source: "inferred" });
  });

  it("uses the Oakportal type first, then choices, then the stored type", () => {
    const specs = readFieldSpecs(
      [
        { key: "custom.a", valueType: "time", type: "date" },
        { key: "custom.b", options: ["Yes", "No"], type: "date" },
        { key: "custom.c", type: "number" },
      ],
      ["custom.a", "custom.b", "custom.c"],
    );
    expect(specs[0]).toMatchObject({ type: "time", source: "set" });
    expect(specs[1]).toMatchObject({ type: "choice", source: "stored", choices: [{ value: "Yes", label: "Yes" }, { value: "No", label: "No" }] });
    expect(specs[2]).toMatchObject({ type: "number", source: "stored" });
  });

  it("reads a stored text on a time key as a time", () => {
    const [spec] = readFieldSpecs([{ key: "custom.agm_time", type: "text" }], ["custom.agm_time"]);
    expect(spec).toMatchObject({ type: "time", source: "inferred" });
  });

  it("does not treat Oakportal's reference type as a field type", () => {
    const [spec] = readFieldSpecs([{ key: "custom.agm_date", type: "field" }], ["custom.agm_date"]);
    expect(spec).toMatchObject({ type: "date", source: "inferred" });
  });

  it("matches a custom entry written without its prefix", () => {
    const [spec] = readFieldSpecs([{ key: "agm_venue", source: "custom", label: "Venue", type: "textarea" }], ["custom.agm_venue"]);
    expect(spec).toMatchObject({ label: "Venue", type: "textarea", source: "stored" });
  });

  it("skips list and per-person entries, and ignores damaged ones", () => {
    const specs = readFieldSpecs(
      [null, 7, { key: "repeat.contacts.applicant", fieldKind: "repeaterName" }, { key: "custom.x", fieldKind: "personField", type: "date" }],
      ["custom.x"],
    );
    expect(specs[0]).toMatchObject({ type: "text", source: "inferred" });
  });

  it("a question that only decides sections is a choice of Yes and No, until a type is set", () => {
    const read = (entry: object) => readFieldSpecs([{ key: "has_nominee", yesNo: true, ...entry }], ["has_nominee"])[0];
    expect(read({})).toMatchObject({ type: "choice", choices: [{ value: "Yes", label: "Yes" }, { value: "No", label: "No" }], source: "inferred" });
    expect(read({ valueType: "text" })).toMatchObject({ type: "text", source: "set" });
    expect(read({ yesNo: false })).toMatchObject({ type: "text" });
  });

  it("a person question is named after the person, unless it was given a name", () => {
    const label = (entry: object) => readFieldSpecs([{ key: "newDirector.name", ...entry }], ["newDirector.name"])[0]!.label;
    expect([label({ valueType: "person" }), label({ valueType: "person", label: "Who joins" }), label({})]).toEqual(["New director", "Who joins", "New director name"]);
  });

  it("removes duplicate options", () => {
    const [spec] = readFieldSpecs([{ key: "custom.c", options: ["A", { value: "A", label: "Again" }, "B", " "] }], ["custom.c"]);
    expect(spec?.choices.map((choice) => choice.value)).toEqual(["A", "B"]);
  });
});

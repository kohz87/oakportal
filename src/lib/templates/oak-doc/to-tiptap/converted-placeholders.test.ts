import { describe, expect, it } from "vitest";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { convertedPlaceholders } from "./converted-placeholders";

const field = (tag: string, key = tag, list: string | null = null) => ({ tag, key, list, count: 1 });

describe("the questions of a converted template", () => {
  it("keep the type and choices they had, with labels that differ from the answers", () => {
    const word = [
      { key: "custom.day", valueType: "date" },
      { key: "custom.kind", options: [{ value: "a", label: "First" }, { value: "b", label: "Second" }] },
      { key: "custom.place", valueType: "choice", options: ["Office", "Online"] },
    ];
    const keys = ["custom.day", "custom.kind", "custom.place", "custom.guess", "company.name"];
    const made = convertedPlaceholders(keys.map((key) => ({ type: "field", key })), word, keys.map((key) => field(key)));
    expect(readFieldSpecs(made, keys.slice(0, 4)).map(({ type, choices, source }) => [type, choices.map((one) => one.value + "=" + one.label), source])).toEqual([
      ["date", [], "set"],
      ["choice", ["a=First", "b=Second"], "set"],
      ["choice", ["Office=Office", "Online=Online"], "set"],
      ["text", [], "inferred"],
    ]);
    expect(made[4]).toEqual({ type: "field", key: "company.name" });
  });

  it("ask for a person where Word had a picked one or the officers of one post", () => {
    const fields = [field("selectedDirector.name"), field("selectedDirector.email"), field("selectedShareholder.name"), field("officer.name", "secretary.name", "repeat.officers.secretary"), field("officer.name", "ceo.name", "repeat.officers.ceo"), field("director.name", "director.name", "repeat.directors")];
    expect(convertedPlaceholders([], [], fields)).toEqual([
      { key: "selectedDirector.name", valueType: "person", options: ["directors"] },
      { key: "selectedShareholder.name", valueType: "person", options: ["shareholders"] },
      { key: "secretary.name", valueType: "person", options: ["secretaries"] },
      { key: "ceo.name", valueType: "person", options: [] },
    ]);
  });
});

// Each choice problem gets its own code, in a fixed order, so the builder can name every one it finds.
import { describe, expect, it } from "vitest";
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";

describe("listFieldOptionProblems", () => {
  it("reports a clean list as no problems", () => {
    expect(
      listFieldOptionProblems({
        type: "DROPDOWN",
        options: [
          { label: "Main board", value: "MB" },
          { label: "Catalist", value: "CAT" },
        ],
      }),
    ).toEqual([]);
  });

  it("reports two choices with the same value", () => {
    expect(
      listFieldOptionProblems({
        type: "SINGLE_CHOICE",
        options: [
          { label: "Main board", value: "X" },
          { label: "Catalist", value: "X" },
        ],
      }),
    ).toEqual(["duplicate_value"]);
  });

  it("no longer reports an Other box, nested choices or a choice rule: they are shown now", () => {
    expect(
      listFieldOptionProblems({
        type: "MULTIPLE_CHOICE",
        options: [
          { label: "Other", value: "other", allowTextInput: true },
          { label: "Pick", value: "pick", childOptions: [{ label: "Sub", value: "sub" }] },
          { label: "Show", value: "show", condition: { fieldKey: "q1", equals: "x" } },
        ],
      }),
    ).toEqual([]);
  });

  it("warns when the minimum is more than the number of choices", () => {
    const options = [{ label: "A", value: "a" }, { label: "B", value: "b" }];
    expect(listFieldOptionProblems({ type: "MULTIPLE_CHOICE", options, validation: { minSelectedOptions: 3 } })).toEqual(["min_selected_too_high"]);
    expect(listFieldOptionProblems({ type: "MULTIPLE_CHOICE", options, validation: { minSelectedOptions: 2 } })).toEqual([]);
  });

  it("warns that a locked choice on a single choice is ignored", () => {
    expect(listFieldOptionProblems({ type: "SINGLE_CHOICE", options: [{ label: "A", value: "a", requiredSelected: true }] })).toEqual(["required_on_single"]);
    expect(listFieldOptionProblems({ type: "MULTIPLE_CHOICE", options: [{ label: "A", value: "a", requiredSelected: true }] })).toEqual([]);
  });

  it("warns when a question that fills in a record has an Other box", () => {
    expect(listFieldOptionProblems({ type: "SINGLE_CHOICE", options: { mapTo: "company.name", choices: [{ label: "Other", value: "o", allowTextInput: true }] } })).toEqual(["other_text_on_mapped"]);
  });

  it("ignores empty child lists and lists that are not objects", () => {
    expect(listFieldOptionProblems({ type: "DROPDOWN", options: [{ label: "Pick", value: "pick", childOptions: [] }, "Plain"] })).toEqual([]);
  });

  it("reports nothing for a question type without choices", () => {
    expect(listFieldOptionProblems({ type: "SHORT_TEXT", options: [{ label: "Other", value: "o", childOptions: [{ label: "x" }] }] })).toEqual([]);
  });

  it("reports several problems in the listed order, once each", () => {
    expect(
      listFieldOptionProblems({
        type: "SINGLE_CHOICE",
        options: [
          { label: "A", value: "X", requiredSelected: true },
          { label: "B", value: "X" },
        ],
      }),
    ).toEqual(["duplicate_value", "required_on_single"]);
  });

  it("warns when a dropdown carries an Other box or nested choices, which it cannot show", () => {
    const other = [{ label: "Other", value: "o", allowTextInput: true }];
    expect(listFieldOptionProblems({ type: "DROPDOWN", options: other })).toEqual(["extras_on_dropdown"]);
    expect(listFieldOptionProblems({ type: "SINGLE_CHOICE", options: other })).toEqual([]);
    const gated = [{ label: "A", value: "a", condition: { fieldKey: "q", equals: "x" } }];
    expect(listFieldOptionProblems({ type: "DROPDOWN", options: gated })).toEqual(["extras_on_dropdown"]);
  });

  it("a mapped dropdown with an Other box reports only the dropdown note, not the record one", () => {
    const options = { mapTo: "company.name", choices: [{ label: "Other", value: "o", allowTextInput: true }] };
    expect(listFieldOptionProblems({ type: "DROPDOWN", options })).toEqual(["extras_on_dropdown"]);
  });
});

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

  it("reports a choice that should open a text box when none is shown", () => {
    expect(listFieldOptionProblems({ type: "DROPDOWN", options: [{ label: "Other", value: "other", allowTextInput: true }] })).toEqual([
      "text_box_not_shown",
    ]);
  });

  it("reports choices nested under other choices", () => {
    expect(
      listFieldOptionProblems({
        type: "MULTIPLE_CHOICE",
        options: [{ label: "Pick", value: "pick", childOptions: [{ label: "Sub", value: "sub" }] }],
      }),
    ).toEqual(["nested_choices"]);
  });

  it("reports a choice with its own show or hide rule", () => {
    expect(
      listFieldOptionProblems({
        type: "DROPDOWN",
        options: [{ label: "Show", value: "show", condition: { fieldKey: "q1", equals: "x" } }],
      }),
    ).toEqual(["choice_rule"]);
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
        type: "DROPDOWN",
        options: [
          { label: "A", value: "X" },
          { label: "B", value: "X" },
          { label: "Other", value: "other", allowTextInput: true },
          { label: "Pick", value: "pick", childOptions: [{ label: "Sub", value: "sub" }] },
          { label: "Show", value: "show", condition: { fieldKey: "q1", equals: "x" } },
        ],
      }),
    ).toEqual(["duplicate_value", "text_box_not_shown", "nested_choices", "choice_rule"]);
  });
});

import { describe, expect, it } from "vitest";
import { readChoiceSettings } from "./read-choice-settings";

function form(pairs: [string, string][]): FormData {
  const data = new FormData();
  for (const [key, value] of pairs) data.append(key, value);
  return data;
}

describe("readChoiceSettings", () => {
  it("a multiple choice sends layout, side-by-side and the minimum", () => {
    const posted = form([["choiceSettingsFor", "MULTIPLE_CHOICE"], ["choiceLayout", "buttons"], ["choiceInlineRight", "true"], ["choiceMinSelected", "3"]]);
    expect(readChoiceSettings(posted)).toEqual({ choiceSettings: { layout: "buttons", inlineRight: true, minSelected: 3 } });
  });

  it("an unticked box and an empty minimum switch the setting off", () => {
    const posted = form([["choiceSettingsFor", "MULTIPLE_CHOICE"], ["choiceLayout", "list"], ["choiceMinSelected", ""]]);
    expect(readChoiceSettings(posted)).toEqual({ choiceSettings: { layout: "list", inlineRight: false, minSelected: null } });
  });

  it("a single choice has no minimum and a dropdown only the own-answer switch", () => {
    expect(readChoiceSettings(form([["choiceSettingsFor", "SINGLE_CHOICE"], ["choiceLayout", "list"], ["choiceMinSelected", "4"]]))).toEqual({ choiceSettings: { layout: "list", inlineRight: false } });
    expect(readChoiceSettings(form([["choiceSettingsFor", "DROPDOWN"], ["choiceAllowCustom", "true"]]))).toEqual({ choiceSettings: { allowCustom: true } });
  });

  it("a question with no choice settings leaves the stored ones alone", () => {
    expect(readChoiceSettings(form([["label", "x"]]))).toEqual({});
  });
});

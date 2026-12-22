import { describe, expect, it } from "vitest";
import { readChoiceSettings } from "@/app/(staff)/documents/forms/[id]/builder/_lib/read-choice-settings";
import { saveFormFieldSchema } from "@/server/forms/schemas";
import { choiceSettingsPatch } from "@/server/forms/choice-settings-patch";
import { toChoiceSettings } from "@/server/forms/public/to-choice-settings";
import { readChoiceRules } from "@/lib/forms/validation/read-choice-rules";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

// The choice layout round trip (NF7): the builder's choice settings are saved as the validation keys, then read back for the
// public form. A key that is null is removed when saved, as mergeFieldValidation does; undefined is left alone.
function savedThenRead(patch: Record<string, unknown>) {
  const stored = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== null && value !== undefined));
  return readFieldValidation(stored);
}

describe("choice layout round trip", () => {
  it("a posted Side by side passes the form reader and the save schema, and is stored as row", () => {
    const posted = new FormData();
    posted.set("choiceSettingsFor", "SINGLE_CHOICE");
    posted.set("choiceLayout", "row");
    const { choiceSettings } = readChoiceSettings(posted);
    const parsed = saveFormFieldSchema.shape.choiceSettings.parse(choiceSettings);
    expect(choiceSettingsPatch(parsed!).choiceLayout).toBe("row");
  });

  it("side by side is saved as row", () => {
    expect(choiceSettingsPatch({ layout: "row" }).choiceLayout).toBe("row");
  });

  it("a list is saved as nothing, and buttons as chips, as before", () => {
    expect(choiceSettingsPatch({ layout: "list" }).choiceLayout).toBeNull();
    expect(choiceSettingsPatch({ layout: "buttons" }).choiceLayout).toBe("chips");
  });

  it("a layout not sent is left alone, so a saved row stays a row on another edit", () => {
    expect(choiceSettingsPatch({ minSelected: 2 }).choiceLayout).toBeUndefined();
  });

  it("row survives save and read to the public form", () => {
    expect(readChoiceRules({ choiceLayout: "row" }).choiceLayout).toBe("row");
    expect(savedThenRead(choiceSettingsPatch({ layout: "row" })).choiceLayout).toBe("row");
    expect(toChoiceSettings(savedThenRead(choiceSettingsPatch({ layout: "row" }))).layout).toBe("row");
  });

  it("the list and the buttons layouts still read back as they were saved", () => {
    expect(toChoiceSettings(savedThenRead(choiceSettingsPatch({ layout: "list" }))).layout).toBe("list");
    expect(toChoiceSettings(savedThenRead(choiceSettingsPatch({ layout: "buttons" }))).layout).toBe("buttons");
  });

  it("side by side keeps the right-hand setting, which is a separate choice", () => {
    const settings = toChoiceSettings(savedThenRead(choiceSettingsPatch({ layout: "row", inlineRight: true })));
    expect(settings).toEqual({ layout: "row", inlineRight: true, minSelected: null, allowCustom: false });
  });

  it("an unknown or differently cased layout still reads as list", () => {
    expect(readChoiceRules({ choiceLayout: "ROW" }).choiceLayout).toBe("list");
    expect(readChoiceRules({ choiceLayout: "side" }).choiceLayout).toBe("list");
  });
});

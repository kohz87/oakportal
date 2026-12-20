import { describe, expect, it } from "vitest";
import { choiceSettingsPatch } from "./choice-settings-patch";

describe("choiceSettingsPatch", () => {
  it("writes Oakcloud's key names: buttons are chips", () => {
    expect(choiceSettingsPatch({ layout: "buttons", inlineRight: true, minSelected: 3, allowCustom: true })).toEqual({
      choiceLayout: "chips",
      choiceInlineRight: true,
      minSelectedOptions: 3,
      allowCustomOption: true,
    });
  });

  it("a setting that is off removes its key (null); a setting not sent is left alone (undefined)", () => {
    expect(choiceSettingsPatch({ layout: "list", inlineRight: false, minSelected: 0 })).toEqual({
      choiceLayout: null,
      choiceInlineRight: null,
      minSelectedOptions: null,
      allowCustomOption: undefined,
    });
  });
});

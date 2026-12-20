import { describe, expect, it } from "vitest";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { columnMembers } from "./column-members";
import type { PublicFormField } from "./public-form-view";

const f = (key: string, over: Record<string, unknown> = {}) => ({ key, type: "SHORT_TEXT", inputType: null, options: [], validation: {}, isReadOnly: false, ...over }) as unknown as PublicFormField;

describe("columnMembers", () => {
  it("leaves out a read-only question and a display row", () => {
    const section = readRepeatSections([f("dirs", { type: "PAGE_BREAK", inputType: "repeat_start" }), f("name"), f("fixed", { isReadOnly: true }), f("dirs_end", { type: "PAGE_BREAK", inputType: "repeat_end" })])[0]!;
    expect(columnMembers(section).map((member) => member.key)).toEqual(["name"]);
  });
});

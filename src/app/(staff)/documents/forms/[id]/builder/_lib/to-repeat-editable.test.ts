import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { toRepeatEditable } from "./to-repeat-editable";

const row = (id: string, type: string, extra: Partial<FormField> = {}): FormField =>
  ({ id, key: id, type, label: id, inputType: null, validation: {}, ...extra }) as unknown as FormField;
const start = row("dirs", "PAGE_BREAK", { inputType: "repeat_start", validation: { repeatMinItems: 2, repeatAddLabel: "Add a director" } });
const name = row("name", "SHORT_TEXT", { label: "Name" });
const end = row("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" });
const all = [start, name, row("pic", "FILE_UPLOAD"), end];

describe("toRepeatEditable", () => {
  it("reads the settings and the questions inside a start marker", () => {
    const result = toRepeatEditable(start, all);
    expect(result?.settings.minItems).toBe(2);
    expect(result?.settings.addLabel).toBe("Add a director");
    expect(result?.members).toEqual([{ key: "name", label: "Name" }]);
  });

  it("gives null for an ordinary question and for an end marker", () => {
    expect(toRepeatEditable(name, all)).toBeNull();
    expect(toRepeatEditable(end, all)).toBeNull();
  });
});

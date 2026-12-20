import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { sectionTitleOf } from "./section-title-of";

const row = (id: string, type: string, extra: Partial<FormField> = {}): FormField =>
  ({ id, key: id, type, label: id, inputType: null, validation: {}, ...extra }) as unknown as FormField;
const start = row("dirs", "PAGE_BREAK", { inputType: "repeat_start", label: "Directors" });
const end = row("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" });
const name = row("name", "SHORT_TEXT");
const other = row("other", "SHORT_TEXT");
const all = [other, start, name, end];

describe("sectionTitleOf", () => {
  it("gives the start label for a question inside", () => {
    expect(sectionTitleOf(name, all)).toBe("Directors");
  });

  it("gives null outside any section, and for the markers themselves", () => {
    expect(sectionTitleOf(other, all)).toBeNull();
    expect(sectionTitleOf(start, all)).toBeNull();
    expect(sectionTitleOf(end, all)).toBeNull();
  });

  it("reads a blank label as Repeating section", () => {
    const blank = [row("dirs", "PAGE_BREAK", { inputType: "repeat_start", label: " " }), name, end];
    expect(sectionTitleOf(name, blank)).toBe("Repeating section");
  });
});

import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import type { SectionField } from "./repeat-types";
import { assertSectionsPaired } from "./assert-sections-paired";

type Row = SectionField & { id: string };
const row = (key: string, type: string, extra: Partial<Row> = {}): Row => ({ id: key, key, type, label: key, ...extra });
const start = row("dirs", "PAGE_BREAK", { inputType: "repeat_start" });
const end = row("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" });

describe("assertSectionsPaired", () => {
  it("refuses moving the end above the start", () => {
    const before = [start, row("name", "SHORT_TEXT"), end];
    const after = [end, start, row("name", "SHORT_TEXT")];
    expect(() => assertSectionsPaired(before, after)).toThrow(ValidationError);
  });

  it("allows moving a question across a marker", () => {
    const before = [start, row("name", "SHORT_TEXT"), end, row("b", "SHORT_TEXT")];
    const after = [start, row("name", "SHORT_TEXT"), row("b", "SHORT_TEXT"), end];
    expect(() => assertSectionsPaired(before, after)).not.toThrow();
  });

  it("allows reordering a form that was already unpaired, when no new problem appears", () => {
    const before = [start, row("name", "SHORT_TEXT")];
    const after = [row("name", "SHORT_TEXT"), start];
    expect(() => assertSectionsPaired(before, after)).not.toThrow();
  });
});

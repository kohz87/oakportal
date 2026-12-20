import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import type { SectionField } from "./repeat-types";
import { assertAllowedInSection } from "./assert-allowed-in-section";

type Row = SectionField & { id: string };
const row = (key: string, type: string, extra: Partial<Row> = {}): Row => ({ id: key, key, type, label: key, ...extra });
const start = row("dirs", "PAGE_BREAK", { inputType: "repeat_start" });
const end = row("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" });

describe("assertAllowedInSection", () => {
  it("refuses an upload moved into a section", () => {
    const before = [row("file", "FILE_UPLOAD"), start, row("name", "SHORT_TEXT"), end];
    const after = [start, row("file", "FILE_UPLOAD"), row("name", "SHORT_TEXT"), end];
    expect(() => assertAllowedInSection(before, after)).toThrow(ValidationError);
  });

  it("allows an upload already inside a section to move about inside it", () => {
    const before = [start, row("name", "SHORT_TEXT"), row("file", "FILE_UPLOAD"), end];
    const after = [start, row("file", "FILE_UPLOAD"), row("name", "SHORT_TEXT"), end];
    expect(() => assertAllowedInSection(before, after)).not.toThrow();
  });

  it("allows a text question inside a section", () => {
    const before = [row("name", "SHORT_TEXT")];
    const after = [start, row("name", "SHORT_TEXT"), end];
    expect(() => assertAllowedInSection(before, after)).not.toThrow();
  });
});

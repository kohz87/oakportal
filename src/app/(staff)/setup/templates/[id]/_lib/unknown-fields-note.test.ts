import { describe, expect, it } from "vitest";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { unknownFieldsNote } from "./unknown-fields-note";

const doc = (...lines: string[]): TiptapNode => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });
const note = (lines: string[], specs: FieldSpec[] = [], words = new Map<string, TiptapNode>()) => unknownFieldsNote(doc(...lines), words, specs);
const spec = (key: string, more: Partial<FieldSpec> = {}): FieldSpec => ({ key, label: "ZZ named", type: "text", choices: [], source: "set", ...more });

describe("what is said beside Publish of fields nobody knows", () => {
  it("is nothing for fields, questions, repeats and sections of the library", () => {
    expect(note(["ZZ {{company.name}} {{ today }} {{amount}} {{custom.bank}} {{nominee.name}}", "{{#each officers as one}}", "{{one.zz}}", "{{/each}}", "{{> zz_scope}}"])).toBeNull();
    expect(note(["ZZ {{lease.end}} {{zz.bank}}"], [spec("lease.end"), spec("zz.bank", { source: "inferred" })])).toBeNull();
  });

  it("names each once, as it was typed, also in a section of the library", () => {
    expect(note(["ZZ {{Company Name}} and {{Company Name}}"])).toBe("“{{Company Name}}” is not a known field: it has to be written into each document.");
    expect(note(["{{company.nmae}}", "{{> zz_scope}}"], [], new Map([["zz_scope", doc("{{zz.unknown}}")]]))).toBe("“{{company.nmae}}” and “{{zz.unknown}}” are not known fields: they have to be written into each document.");
  });

  it("stays one line, however many there are", () => {
    expect(note(["{{ZZ A}} {{ZZ B}} {{ZZ C}} {{ZZ D}} {{ZZ E}}"])).toBe("“{{ZZ A}}”, “{{ZZ B}}”, “{{ZZ C}}” and 2 others are not known fields: they have to be written into each document.");
  });
});

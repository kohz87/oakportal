import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { readRepeatSections } from "./read-repeat-sections";
import type { SectionField } from "./repeat-types";

const question = (key: string): SectionField => ({ key, type: "SHORT_TEXT" });
const startMarker = (key: string, validation?: unknown): SectionField => ({
  key,
  type: "PAGE_BREAK",
  inputType: "repeat_start",
  validation,
});
const endMarker = (key: string): SectionField => ({ key, type: "PAGE_BREAK", inputType: "repeat_end" });
const pageBreak = (key: string): SectionField => ({ key, type: "PAGE_BREAK", inputType: null });
const blockDivider = (key: string): SectionField => ({ key, type: "PAGE_BREAK", inputType: "block_divider" });

describe("readRepeatSections", () => {
  it("reads two closed sections with a question between them", () => {
    const fields = [startMarker("s1"), question("a"), endMarker("e1"), question("mid"), startMarker("s2"), question("b"), endMarker("e2")];
    const sections = readRepeatSections(fields);
    expect(sections).toHaveLength(2);
    expect(sections[0]).toMatchObject({ startIndex: 0, endIndex: 3, end: fields[2], fields: [fields[1]] });
    expect(sections[1]).toMatchObject({ startIndex: 4, endIndex: 7, end: fields[6], fields: [fields[5]] });
  });

  it("closes an unclosed section at a page boundary or the next start", () => {
    const byPage = readRepeatSections([startMarker("s1"), question("a"), pageBreak("pb"), question("b")]);
    expect(byPage).toHaveLength(1);
    expect(byPage[0]).toMatchObject({ startIndex: 0, endIndex: 2, end: null, fields: [question("a")] });

    const byNextStart = readRepeatSections([startMarker("s1"), question("a"), startMarker("s2"), question("b"), endMarker("e2")]);
    expect(byNextStart).toHaveLength(2);
    expect(byNextStart[0]).toMatchObject({ startIndex: 0, endIndex: 2, end: null, fields: [question("a")] });
    expect(byNextStart[1]).toMatchObject({ startIndex: 2, endIndex: 5, fields: [question("b")] });
  });

  it("ignores a stray repeat_end and skips page breaks and block dividers inside sections", () => {
    const fields = [
      endMarker("stray"),
      startMarker("s1", { repeatMinItems: 2, repeatAddLabel: "Add person" }),
      question("a"),
      pageBreak("pb"),
      blockDivider("bd"),
      question("b"),
      endMarker("e1"),
    ];
    const sections = readRepeatSections(fields);
    expect(sections).toHaveLength(1);
    expect(sections[0]?.startIndex).toBe(1);
    expect(sections[0]?.endIndex).toBe(7);
    expect(sections[0]?.fields.map((f) => f.key)).toEqual(["a", "b"]);
    expect(sections[0]?.settings.minItems).toBe(2);
    expect(sections[0]?.settings.addLabel).toBe("Add person");
  });

  it("keeps block dividers inside an unclosed section as skipped rows rather than ending the section", () => {
    const fields = [startMarker("s1"), question("a"), blockDivider("bd"), question("b")];
    const sections = readRepeatSections(fields);
    expect(sections).toHaveLength(1);
    expect(sections[0]).toMatchObject({ startIndex: 0, endIndex: 4, end: null });
    expect(sections[0]?.fields.map((f) => f.key)).toEqual(["a", "b"]);
  });

  it("returns empty fields for an empty section and [] when no markers exist", () => {
    expect(readRepeatSections([startMarker("s1"), endMarker("e1")])[0]?.fields).toEqual([]);
    expect(readRepeatSections([question("a"), pageBreak("pb")])).toEqual([]);
  });

  it("never produces overlapping sections and places every member inside its own section (property)", () => {
    const kindArb = fc.constantFrom<"start" | "end" | "pb" | "bd" | "q">("start", "end", "pb", "bd", "q");
    fc.assert(
      fc.property(fc.array(kindArb, { maxLength: 20 }), (kinds) => {
        const fields: SectionField[] = kinds.map((kind, i) => {
          if (kind === "start") return startMarker(`k${i}`);
          if (kind === "end") return endMarker(`k${i}`);
          if (kind === "pb") return pageBreak(`k${i}`);
          if (kind === "bd") return blockDivider(`k${i}`);
          return question(`k${i}`);
        });
        const sections = readRepeatSections(fields);
        let prevEnd = 0;
        for (const section of sections) {
          expect(section.startIndex).toBeGreaterThanOrEqual(prevEnd);
          expect(section.endIndex).toBeGreaterThan(section.startIndex);
          expect(section.endIndex).toBeLessThanOrEqual(fields.length);
          const slice = fields.slice(section.startIndex, section.endIndex);
          for (const member of section.fields) {
            const idx = slice.indexOf(member);
            expect(idx).toBeGreaterThan(0);
          }
          prevEnd = section.endIndex;
        }
      }),
    );
  });
});

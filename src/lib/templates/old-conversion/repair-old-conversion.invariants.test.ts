import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapMark, TiptapNode } from "@/lib/templates/tiptap-types";
import { repairOldConversion } from "./repair-old-conversion";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ARIAL = { page: { font: "arial", sizePt: 10, lineHeight: 1.15, afterPt: 0 } };
const doc = (content: TiptapNode[], attrs: Record<string, unknown> = ARIAL): TiptapNode => ({ type: "doc", attrs, content });
const line = (...content: TiptapNode[]): TiptapNode => ({ type: "paragraph", content });
const text = (value: string, marks?: TiptapMark[]): TiptapNode => ({ type: "text", text: value, ...(marks ? { marks } : {}) });
const letters = (fontFamily: string | null, fontSize: string): TiptapMark => ({ type: "textStyle", attrs: { fontFamily, fontSize } });
// What a line prints for one value of its date, a live field or {{key}} text alike.
const print = (node: TiptapNode, value: string): string => (node.content ?? []).map((child) => (child.type === "oakField" ? printFieldLook(value, fieldLookOf(child.marks)) : (child.text ?? "").replace(/\{\{[^}]+\}\}/g, () => printFieldLook(value, fieldLookOf(child.marks))))).join("");

const day = fc.date({ min: new Date("1990-01-01T00:00:00Z"), max: new Date("2099-12-31T00:00:00Z"), noInvalidDate: true });
const key = fc.constantFrom("resolution.date", "meeting.date", "document.signedOn");
// A date as somebody may have typed or picked it.
const written = (date: Date) => {
  const [year, month, at] = [date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()];
  const two = (value: number) => String(value).padStart(2, "0");
  return fc.constantFrom(at + " " + MONTHS[month]!.slice(0, 3) + " " + year, at + " " + MONTHS[month] + " " + year, year + "-" + two(month + 1) + "-" + two(at), two(at) + "/" + two(month + 1) + "/" + year);
};

describe("a date in parts of an old conversion", () => {
  it("prints its day, its month and its year, in every form of the date, in a template and in a draft", () => {
    fc.assert(
      fc.property(day.chain((date) => fc.tuple(fc.constant(date), written(date))), key, fc.constantFrom(", ", " ", " , "), fc.boolean(), fc.boolean(), fc.constantFrom("", ".", " at the office"), ([date, value], name, sign, live, bold, tail) => {
        const field = (): TiptapNode => (live ? { type: "oakField", attrs: { key: name } } : text("{{" + name + "}}", bold ? [{ type: "bold" }] : undefined));
        const whole = live || bold;
        const old = whole ? line(text("Dated this "), field(), text(" day of "), field(), text(sign), field(), ...(tail ? [text(tail)] : [])) : line(text("Dated this {{" + name + "}} day of {{" + name + "}}" + sign + "{{" + name + "}}" + tail));
        const now = repairOldConversion(doc([old])).content![0]!;
        expect(print(now, value)).toBe("Dated this " + date.getUTCDate() + " day of " + MONTHS[date.getUTCMonth()] + sign + date.getUTCFullYear() + tail);
        if (!live && bold) expect(now.content!.filter((node) => node.marks?.some((mark) => mark.type === "bold"))).toHaveLength(3);
        // Once is enough: what is repaired, or was chosen by somebody, stays.
        const again = doc([now]);
        expect(repairOldConversion(again)).toBe(again);
      }),
    );
  });

  // Regression: with a space before the comma two of the three were repaired, so the year stood twice.
  it("is repaired whole or not at all: all three were lost, or all but a month alone", () => {
    const look = (date: string): TiptapMark[] => [{ type: "fieldLook", attrs: { date, letterCase: null, paragraphs: false } }];
    const field = (date?: string) => text("{{resolution.date}}", date ? look(date) : undefined);
    const parts = (day: string | undefined, month: string | undefined, year: string | undefined, sign = ", ") => doc([line(text("this "), field(day), text(" day of "), field(month), text(sign), field(year))]);
    const patterns = (node: TiptapNode) => node.content![0]!.content!.flatMap((child) => (child.text!.startsWith("{{") ? [fieldLookOf(child.marks)?.date ?? null] : []));
    expect(patterns(repairOldConversion(parts(undefined, undefined, undefined, " , ")))).toEqual(["d", "MMMM", "yyyy"]);
    expect(patterns(repairOldConversion(parts(undefined, "MMMM", undefined)))).toEqual(["d", "MMMM", "yyyy"]);
    for (const same of [parts("d", undefined, undefined), parts(undefined, undefined, "yyyy"), parts(undefined, "MMM", undefined), parts("do", "MMMM", undefined), parts(undefined, undefined, undefined, "; ")]) expect(repairOldConversion(same)).toBe(same);
  });

  it("prints a month with its year when it stands in two parts", () => {
    const now = repairOldConversion(doc([line(text("this {{resolution.date}} day of {{resolution.date}}"))]));
    expect(print(now.content![0]!, "3 Dec 2026")).toBe("this 3 day of December 2026");
  });

  it("leaves every other text the same object: one date, two different dates, a date whose print was chosen", () => {
    const chosen = [{ type: "fieldLook", attrs: { date: "do", letterCase: null, paragraphs: false } }];
    for (const old of [
      line(text("Dated {{resolution.date}}")),
      line(text("From {{lease.start}} day of {{lease.end}}, {{lease.end}}")),
      line(text("{{resolution.date}} and {{resolution.date}}")),
      line(text("The "), text("{{resolution.date}}", chosen), text(" day of {{resolution.date}}, {{resolution.date}}")),
    ]) {
      const same = doc([old]);
      expect(repairOldConversion(same)).toBe(same);
    }
  });
});

describe("the resolutions of an old conversion", () => {
  const section = (id: string, repeat: string | null, page = ARIAL as Record<string, unknown>) =>
    doc([{ type: "oakSection", attrs: { ...newSectionAttrs(id, "Resolution", "required"), numbered: true, repeat }, content: [
      { type: "heading", attrs: { level: 3 }, content: [text("{{resolution.heading}}", [letters("georgia", "12pt")])] },
      line(text("{{resolution.wording}}", [letters("georgia", "11pt")])),
    ] }], page);

  it("get the template's own font and size, and a full stop after the number, in a template and in a draft", () => {
    for (const old of [section("s2", "resolutions"), section("res-a1", null)]) {
      const now = repairOldConversion(old).content![0]!;
      expect(now.attrs!.numberStop).toBe(true);
      expect(now.content![0]!.content![0]!.marks).toEqual([letters(null, "10pt")]);
      expect(now.content![1]!.content![0]!.marks).toBeUndefined();
    }
  });

  it("stay as they are in Oakportal's own letters, elsewhere, and in letters somebody chose", () => {
    const chosen = doc([{ ...section("s2", "resolutions").content![0]!, content: [{ type: "heading", attrs: { level: 3 }, content: [text("{{resolution.heading}}", [letters("georgia", "14pt")])] }] }]);
    for (const same of [section("s2", "resolutions", {}), section("s2", null), chosen]) expect(repairOldConversion(same)).toBe(same);
  });
});

import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { buildPdfItems } from "./build-pdf-items";

let n = 0;
const field = (patch: Record<string, unknown>): FormField => {
  n += 1;
  return { id: "id" + n, key: "q" + n, type: "SHORT_TEXT", label: "Question " + n, inputType: null, subtext: null, options: null, validation: null, layoutWidth: 100, condition: null, ...patch } as unknown as FormField;
};
const titles = (fields: FormField[], answers: Record<string, unknown>) =>
  buildPdfItems({ fields, answers, uploadNames: new Map(), files: [] }).map((item) =>
    item.kind === "repeat" ? item.repeat.title : item.kind === "info" ? item.block.title : item.field.label,
  );
const section = (key: string, label: string) => [
  field({ key: key + "s", type: "PAGE_BREAK", inputType: "repeat_start", label }),
  field({ key: key + "m", label: key + " member" }),
  field({ key: key + "e", type: "PAGE_BREAK", inputType: "repeat_end" }),
];
const heading = (key: string, level: number, extra: Record<string, unknown> = {}) =>
  field({ key, type: "PARAGRAPH", inputType: "info_heading_" + level, label: key, validation: { infoShowInPdf: true }, ...extra });
// A question shown only when "gate" says Yes, so it is hidden here.
const hiddenQuestion = (key: string) => field({ key, label: key, condition: { fieldKey: "gate", operator: "equals", value: "Yes" } });

describe("buildPdfItems with nothing to print", () => {
  // The tester's PDF: "Please provide details" three times with nothing under it, between answered questions.
  it("prints no title for a repeating section with no entries", () => {
    const fields = [
      field({ key: "pep", label: "PEP status" }),
      ...section("a", "Please provide details"),
      ...section("b", "Please provide details"),
      field({ key: "risk", label: "Jurisdictional risk" }),
      field({ key: "nominee", label: "Nominee status" }),
      ...section("c", "Please provide details"),
      field({ key: "docs", label: "Supporting documents" }),
    ];
    expect(titles(fields, { pep: "No", risk: "No", nominee: "No", docs: "NRIC", bm: [""] })).toEqual(["PEP status", "Jurisdictional risk", "Nominee status", "Supporting documents"]);
  });

  it("never makes a repeat item with no entries, whatever is answered", () => {
    const values: unknown[] = [undefined, [], [""], ["", ""], ["x"], ["", "x"], "", null];
    for (const first of values) {
      for (const second of values) {
        const fields = [...section("a", "One"), ...section("b", "Two")];
        const items = buildPdfItems({ fields, answers: { am: first, bm: second }, uploadNames: new Map(), files: [] });
        for (const item of items) if (item.kind === "repeat") expect(item.repeat.entries.length).toBeGreaterThan(0);
      }
    }
  });

  it("drops a heading whose questions are all hidden, and keeps one with a shown or unanswered question", () => {
    const fields = [field({ key: "gate" }), heading("Hidden part", 2), hiddenQuestion("h1"), heading("Blank part", 2), field({ key: "blank", label: "blank" })];
    expect(titles(fields, { gate: "No" })).toEqual([fields[0]!.label, "Blank part", "blank"]);
  });

  it("drops a heading over only an empty repeating section", () => {
    expect(titles([heading("Directors", 2), ...section("a", "Director"), field({ key: "z", label: "z" })], {})).toEqual(["Directors", "z"]);
    expect(titles([heading("Directors", 2), ...section("a", "Director")], {})).toEqual([]);
  });

  it("keeps a main heading whose sub-heading has a question to show", () => {
    const fields = [field({ key: "gate" }), heading("Main", 1), hiddenQuestion("h1"), heading("Sub", 2), field({ key: "s", label: "s" })];
    expect(titles(fields, { gate: "No", s: "x" })).toEqual([fields[0]!.label, "Main", "Sub", "s"]);
  });

  it("keeps a main heading over a sub-heading that has text of its own", () => {
    const fields = [field({ key: "gate" }), heading("Main", 1), hiddenQuestion("h1"), heading("Sub", 2, { subtext: "<p>Read this</p>" })];
    expect(titles(fields, { gate: "No" })).toEqual([fields[0]!.label, "Main", "Sub"]);
  });

  it("keeps a heading with text of its own", () => {
    const fields = [field({ key: "gate" }), heading("Notice", 2, { subtext: "<p>Read this</p>" }), hiddenQuestion("h1")];
    expect(titles(fields, { gate: "No" })).toEqual([fields[0]!.label, "Notice"]);
  });
});

import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { buildPdfItems } from "./build-pdf-items";

let n = 0;
function field(patch: Partial<FormField>): FormField {
  n += 1;
  return { id: "id" + n, key: "q" + n, type: "SHORT_TEXT", label: "Question " + n, inputType: null, subtext: null, options: null, validation: null, layoutWidth: 100, condition: null, ...patch } as unknown as FormField;
}
const build = (fields: FormField[], answers: Record<string, unknown>, files = new Map<string, string[]>()) =>
  buildPdfItems({ fields, answers, uploadNames: new Map(), files: [...files].flatMap(([fieldKey, list]) => list.map((name) => ({ fieldKey: fieldKey === "" ? null : fieldKey, name }))) });

describe("buildPdfItems", () => {
  it("keeps form order and each question's width", () => {
    const items = build([field({ key: "a", layoutWidth: 50 }), field({ key: "b", layoutWidth: 25 })], { a: "one", b: "two" });
    expect(items.map((item) => (item.kind === "field" ? [item.field.text, item.field.width] : null))).toEqual([["one", 50], ["two", 25]]);
  });

  it("starts a row where the question asks for a break", () => {
    const items = build([field({ key: "a", validation: { layoutBreakBefore: true } })], { a: "x" });
    expect(items[0]).toMatchObject({ kind: "field", field: { breakBefore: true } });
  });

  it("skips hidden questions, HTML and page breaks", () => {
    const items = build([field({ key: "h", type: "HIDDEN" }), field({ key: "p", type: "PAGE_BREAK" }), field({ key: "t", type: "HTML" }), field({ key: "a" })], { a: "kept" });
    expect(items).toHaveLength(1);
  });

  it("shows an info block only when it is marked to show in the PDF", () => {
    const hidden = build([field({ key: "i", type: "PARAGRAPH", inputType: "info_text", subtext: "<p>Hello</p>" })], {});
    expect(hidden).toHaveLength(0);
    const shown = build([field({ key: "i", type: "PARAGRAPH", inputType: "info_text", subtext: "<p>Hello</p><script>x</script>", validation: { infoShowInPdf: true } })], {});
    expect(shown).toHaveLength(1);
    const block = shown[0];
    expect(block?.kind === "info" ? block.block.html : "").toContain("Hello");
    expect(block?.kind === "info" ? block.block.html : "").not.toContain("<script>");
  });

  it("turns a drawn signature into an image source and never prints its text", () => {
    const items = build([field({ key: "s", type: "SIGNATURE" })], { s: "data:image/png;base64,iVBORw0KGgo=" });
    expect(items[0]).toMatchObject({ kind: "field", field: { text: "", signatureSrc: "data:image/png;base64,iVBORw0KGgo=" } });
  });

  it("keeps a typed signature as text and refuses a hostile data address", () => {
    const typed = build([field({ key: "s", type: "SIGNATURE" })], { s: "Mei Ling Tan" });
    expect(typed[0]).toMatchObject({ field: { text: "Mei Ling Tan", signatureSrc: null } });
    const hostile = build([field({ key: "s", type: "SIGNATURE" })], { s: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" });
    expect(hostile[0]).toMatchObject({ field: { signatureSrc: null } });
  });

  it("lists a file question's download names", () => {
    const items = build([field({ key: "f", type: "FILE_UPLOAD" })], { f: ["u1"] }, new Map([["f", ["passport.pdf"]]]));
    expect(items[0]).toMatchObject({ field: { files: ["passport.pdf"] } });
  });

  it("groups a repeating section into one card per entry titled by its item label", () => {
    const fields = [
      field({ key: "start", type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors", validation: { repeatItemLabel: "Director" } }),
      field({ key: "name", label: "Name", layoutWidth: 50 }),
      field({ key: "end", type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    const items = build(fields, { name: ["Mei Ling Tan", "Arjun Nair"] });
    expect(items).toHaveLength(1);
    const repeat = items[0];
    expect(repeat?.kind === "repeat" ? repeat.repeat.entries.map((entry) => entry.title) : []).toEqual(["Director 1", "Director 2"]);
    expect(repeat?.kind === "repeat" ? repeat.repeat.entries[1]?.fields[0]?.text : "").toBe("Arjun Nair");
  });

  it("gives a repeating upload question no empty cards and lists its files, and any file with no question, under Attachments", () => {
    const fields = [
      field({ key: "start", type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors", validation: { repeatItemLabel: "Director" } }),
      field({ key: "dname", label: "Name" }),
      field({ key: "dscan", type: "FILE_UPLOAD", label: "Scan" }),
      field({ key: "end", type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    const items = buildPdfItems({
      fields,
      answers: { dname: ["Mei Ling Tan"], dscan: ["u1", "u2", "u3"] },
      uploadNames: new Map(),
      files: [
        { fieldKey: "dscan", name: "one.pdf" },
        { fieldKey: "dscan", name: "two.pdf" },
        { fieldKey: null, name: "loose.pdf" },
      ],
    });
    const repeat = items[0];
    expect(repeat?.kind === "repeat" ? repeat.repeat.entries : []).toHaveLength(1);
    expect(items[1]).toMatchObject({ kind: "field", field: { label: "Attachments", files: ["one.pdf", "two.pdf", "loose.pdf"] } });
  });

  it("does not repeat a file under Attachments when its question shows it", () => {
    const items = build([field({ key: "f", type: "FILE_UPLOAD" })], { f: ["u1"] }, new Map([["f", ["passport.pdf"]]]));
    expect(items).toHaveLength(1);
  });

  it("names a dropdown fed from a section, in the section and outside it, never by its stored id", () => {
    const fields = [
      field({ key: "start", type: "PAGE_BREAK", inputType: "repeat_start", label: "People" }),
      field({ key: "person_name", label: "Name" }),
      field({ key: "end", type: "PAGE_BREAK", inputType: "repeat_end" }),
      field({ key: "who", type: "DROPDOWN", label: "Who signs", validation: { optionsFromRepeatFieldKey: "person_name" } }),
      field({ key: "backup", type: "DROPDOWN", label: "Backup", validation: { optionsFromRepeatFieldKey: "person_name" } }),
    ];
    const items = build(fields, { person_name: ["Ann", "Bo"], who: "new-person:1", backup: "new-person:0" });
    const who = items.find((item) => item.kind === "field" && item.field.label === "Who signs");
    expect(who).toMatchObject({ field: { text: "Bo" } });
    expect(JSON.stringify(items)).not.toContain("new-person");
  });

  it("draws a signature stored inside a section as an image, with the entry's width", () => {
    const png = "data:image/png;base64,iVBORw0KGgo=";
    const fields = [
      field({ key: "start", type: "PAGE_BREAK", inputType: "repeat_start", label: "Signers" }),
      field({ key: "who", label: "Who" }),
      field({ key: "sig", type: "SIGNATURE", label: "Signature", layoutWidth: 50 }),
      field({ key: "end", type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    const repeat = build(fields, { who: ["Ann"], sig: [png] })[0];
    expect(repeat?.kind === "repeat" ? repeat.repeat.entries[0]?.fields[1] : null).toMatchObject({ text: "", signatureSrc: png, width: 50 });
  });
});

describe("buildPdfItems wording kept with the response", () => {
  const labels = (items: ReturnType<typeof buildPdfItems>) => items.map((item) => (item.kind === "field" ? item.field.label : item.kind === "info" ? item.block.title || item.block.html : "repeat"));
  const base = { answers: { a: "one", gone: ["u1"], old: "two" }, uploadNames: new Map<string, string>() };

  it("prints questions no longer on the form last, under their own heading, each file once", () => {
    const files = [{ fieldKey: "gone", name: "passport.pdf" }, { fieldKey: null, name: "loose.pdf" }];
    const items = buildPdfItems({ ...base, fields: [field({ key: "a", label: "A" })], removed: [field({ key: "old", label: "Old" }), field({ key: "gone", label: "Gone", type: "FILE_UPLOAD" })], files });
    expect(labels(items)).toEqual(["A", "Attachments", "Questions no longer on the form", "Old", "Gone"]);
    expect(items.flatMap((item) => (item.kind === "field" ? item.field.files : []))).toEqual(["loose.pdf", "passport.pdf"]);
  });

  it("notes the question known to be edited, and says once at the top when nobody can tell", () => {
    const fields = [field({ key: "a", label: "A" }), field({ key: "old", label: "Old" })];
    const known = buildPdfItems({ ...base, fields, files: [], edited: { edited: new Set(["old"]), maybeEdited: false } });
    expect(known.map((item) => (item.kind === "field" ? (item.field.note ?? null) : "info"))).toEqual([null, "This question was edited after this answer."]);
    const maybe = labels(buildPdfItems({ ...base, fields, files: [], edited: { edited: new Set(), maybeEdited: true } }));
    expect(maybe[0]).toContain("Some questions may have been edited after they were answered.");
    expect(maybe.slice(1)).toEqual(["A", "Old"]);
  });

  it("puts no note beside a question nobody answered", () => {
    const items = buildPdfItems({ ...base, answers: { b: "" }, fields: [field({ key: "a" }), field({ key: "b" })], files: [], edited: { edited: new Set(["a", "b"]), maybeEdited: false } });
    expect(items).toHaveLength(2);
    expect(JSON.stringify(items)).not.toContain("was edited");
  });
});

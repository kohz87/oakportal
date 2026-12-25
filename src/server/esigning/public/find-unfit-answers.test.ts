import fc from "fast-check";
import { PDFDocument } from "pdf-lib";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { findUnfitAnswers } from "./find-unfit-answers";
import type { SigningDocumentView } from "./load-signing-session";
import { stampSignedPdf } from "./stamp-signed-pdf";

vi.mock("./load-field-boxes", () => ({ loadFieldBoxes: async () => new Map([["f", { width: 400, height: 200 }], ["small", { width: 20, height: 12 }]]) }));

const ctx = makeSystemCtx("ws", "Test", []);
const field = (id: string, type: string) => ({ id, type, pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.6, heightPercent: 0.2, label: null, required: true, value: null, hasSignature: false });
const page = (type: string, id = "f"): SigningDocumentView[] => [{ id: "d", fileName: "ZZ.pdf", pageCount: 1, fields: [field(id, type)] }];
let blank: Uint8Array;
beforeAll(async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  blank = await pdf.save();
});

describe("answers that can't be printed", () => {
  it("says where the letters stand, once each, and never the letters", async () => {
    expect(await findUnfitAnswers(ctx, page("TEXT"), { f: "  Mr ส ว ส " }, "Mei")).toEqual([{ fieldId: "f", why: "print", at: [3, 5] }]);
  });

  it("lets the name staff wrote pass in a name box, and only that name", async () => {
    expect(await findUnfitAnswers(ctx, page("NAME"), { f: " สมชาย " }, "สมชาย")).toEqual([]);
    expect(await findUnfitAnswers(ctx, page("NAME"), { f: "สมชาย X" }, "สมชาย")).toMatchObject([{ why: "print" }]);
    expect(await findUnfitAnswers(ctx, page("TEXT"), { f: "สมชาย" }, "สมชาย")).toMatchObject([{ why: "print" }]);
  });

  it("names the letters before the size, one problem for a box", async () => {
    expect(await findUnfitAnswers(ctx, page("TEXT", "small"), { small: "ส".repeat(300) }, "Mei")).toEqual([{ fieldId: "small", why: "print", at: [0] }]);
  });

  it("refuses exactly what the stamp would print as a question mark", async () => {
    const letters = fc.constantFrom("a", "é", "e\u0301", " ", "அ", "م", "陈", "’", "\u200B", "\uFE0F", "ส", "😀", "김", "\t", "\u0085", "\u202E");
    await fc.assert(
      fc.asyncProperty(fc.array(letters, { minLength: 1, maxLength: 12 }).map((all) => all.join("")).filter((text) => text.trim() !== ""), async (text) => {
        const report = { unsupported: new Set<string>() };
        await stampSignedPdf(blank, [{ kind: "text", text: text.trim(), pageNumber: 1, xPercent: 0.1, yPercent: 0.1, widthPercent: 0.6, heightPercent: 0.2 }], report);
        const [problem] = await findUnfitAnswers(ctx, page("TEXT"), { f: text }, "Mei");
        const characters = [...text.trim().normalize("NFC")];
        expect(new Set((problem?.at ?? []).map((place) => characters[place]))).toEqual(report.unsupported);
      }),
      { numRuns: 40 },
    );
  }, 60_000);
});

import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { fitTextBox } from "@/lib/esigning-fields/fit-text-box";
import { sortSignerFields } from "@/lib/esigning-fields/sort-signer-fields";
import { createPdfFontSet } from "@/lib/pdf-fonts";
import { logger } from "@/lib/log/logger";
import type { FieldProblem } from "./plan-field-values";
import { loadFieldBoxes } from "./load-field-boxes";
import type { SigningDocumentView } from "./load-signing-session";
import { sanitizePdfText } from "./sanitize-pdf-text";

const TEXT_TYPES = new Set(["NAME", "COMPANY", "TITLE", "TEXT"]);
const MAX_TEXT = 500;
// As many characters as one message names.
const MAX_NAMED = 10;

// Typed answers that the stamp could not print, or not fit in their boxes, measured with the same fonts and layout the stamp uses. The signer's own name as
// staff wrote it is never refused for its letters: they cannot change it. A box too small for one letter is never refused. Never blocks signing on our own
// failure: an error gives [].
export async function findUnfitAnswers(ctx: Ctx, documents: SigningDocumentView[], inputs: Record<string, string>, signerName: string): Promise<FieldProblem[]> {
  try {
    const candidates = documents.flatMap((doc) =>
      sortSignerFields(doc.fields)
        .filter((field) => TEXT_TYPES.has(field.type))
        .map((field) => ({ doc, field, text: (inputs[field.id] ?? "").trim() }))
        .filter((c) => c.text.length >= 1 && c.text.length <= MAX_TEXT),
    );
    if (candidates.length === 0) return [];

    const holding = documents.filter((doc) => candidates.some((c) => c.doc === doc));
    const boxes = await loadFieldBoxes(ctx, holding);
    const pdf = await PDFDocument.create();
    const report = { unsupported: new Set<string>() };
    const fonts = await createPdfFontSet(pdf, report);
    await fonts.prepare([...candidates.map((c) => sanitizePdfText(c.text)), "W"]);
    const measure = (text: string, size: number) => fonts.measure(text, size);

    const problems: FieldProblem[] = [];
    const givenName = signerName.trim().normalize("NFC");
    for (const { field, text } of candidates) {
      const answer = sanitizePdfText(text).normalize("NFC");
      report.unsupported.clear();
      measure(answer, 10);
      if (report.unsupported.size > 0 && !(field.type === "NAME" && text.normalize("NFC") === givenName)) {
        const characters = [...answer];
        const at = [...report.unsupported].map((ch) => characters.indexOf(ch)).filter((position) => position >= 0);
        problems.push({ fieldId: field.id, why: "print", at: at.sort((x, y) => x - y).slice(0, MAX_NAMED) });
        continue;
      }
      const box = boxes.get(field.id);
      if (!box) continue;
      const fits = fitTextBox({ text: sanitizePdfText(text), width: box.width, height: box.height, measure }).fits;
      const oneLetterFits = fitTextBox({ text: "W", width: box.width, height: box.height, measure }).fits;
      if (!fits && oneLetterFits) problems.push({ fieldId: field.id, why: "fit" });
    }
    return problems;
  } catch {
    logger.error("Could not check the typed answers against their boxes");
    return [];
  }
}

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

// Typed answers that the stamp could not fit in their boxes, measured with the same fonts and layout the stamp uses.
// A box too small for one letter is never refused. Never blocks signing on our own failure: an error gives [].
export async function findUnfitAnswers(ctx: Ctx, documents: SigningDocumentView[], inputs: Record<string, string>): Promise<FieldProblem[]> {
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
    const fonts = await createPdfFontSet(pdf);
    await fonts.prepare([...candidates.map((c) => sanitizePdfText(c.text)), "W"]);
    const measure = (text: string, size: number) => fonts.measure(text, size);

    const problems: FieldProblem[] = [];
    for (const { field, text } of candidates) {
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

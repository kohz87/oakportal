import { randomUUID } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import type { RenderedTemplatePdf } from "../render-template-pdf";
import { keptPreviews, type KeptPreview } from "./kept-previews";

const KEPT_MS = 2 * 60 * 60_000;
const MOST_EACH = 5;
const MOST_BYTES = 100 * 1024 * 1024;

// Keeps a PDF that was just made, so that a tab can open it, load it again and save it under its own name (find-preview.ts). Answers the id of its address. The oldest go first: over so many of one person, and over so much for all together.
// The new one itself always stays, for it is about to be opened.
export function keepPreview({ userId, workspaceId }: Ctx, templateId: string, pdf: RenderedTemplatePdf): string {
  const id = randomUUID();
  const timer = setTimeout(() => keptPreviews.delete(id), KEPT_MS);
  // It never keeps the program from ending.
  timer.unref();
  const drop = ([key, one]: [string, KeptPreview]) => {
    clearTimeout(one.timer);
    keptPreviews.delete(key);
  };
  [...keptPreviews].filter(([, one]) => one.userId === userId).slice(0, 1 - MOST_EACH).forEach(drop);
  let bytes = [...keptPreviews.values()].reduce((sum, one) => sum + one.pdf.bytes.byteLength, pdf.bytes.byteLength);
  for (const entry of [...keptPreviews]) {
    if (bytes <= MOST_BYTES) break;
    bytes -= entry[1].pdf.bytes.byteLength;
    drop(entry);
  }
  keptPreviews.set(id, { pdf, userId, workspaceId, templateId, timer });
  return id;
}

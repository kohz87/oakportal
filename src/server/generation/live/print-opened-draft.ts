import type { GeneratedDocument } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { scrubIdNumbers } from "../id-numbers/scrub-id-numbers";
import { writeIdNumberAudit } from "../id-numbers/write-id-number-audit";
import { loadTypedIds } from "./load-typed-ids";
import { printLiveHtml } from "./print-live-html";
import { readDraftLive } from "./read-draft-live";

// Makes a file of a draft that opens otherwise than it was printed last (read-draft-live.ts), from the page as it opens, so that a download says what the screen says; null for any other document, whose stored file is right.
// Nothing is stored. Full ID numbers in it are recorded as whenever they are printed.
export async function printOpenedDraft(ctx: Ctx, doc: GeneratedDocument, print: (html: string) => Promise<Uint8Array>): Promise<Uint8Array | null> {
  const { live, repaired } = await readDraftLive(ctx, doc);
  if (!live || !repaired) return null;
  const db = getScopedDb(ctx);
  const secrets = new Set<string>();
  try {
    const { html, idAudit } = await printLiveHtml(ctx, live, secrets, await loadTypedIds(db, doc.id));
    const bytes = await print(html);
    if (idAudit) {
      const item = await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: doc.id }, orderBy: { createdAt: "desc" }, select: { batchId: true } });
      await db.$transaction((tx) => writeIdNumberAudit(tx, ctx, { batchId: item?.batchId ?? doc.id, ...idAudit, regenerated: true }));
    }
    return bytes;
  } catch (err) {
    throw secrets.size > 0 ? scrubIdNumbers(err, secrets) : err;
  }
}

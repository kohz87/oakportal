import { writeAudit } from "@/lib/audit/write-audit";
import { complete } from "@/lib/ai/complete";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { logger } from "@/lib/log/logger";
import { buildPlacementMessages } from "./build-placement-messages";
import { getEnvelopeDocumentFile } from "./get-envelope-document-file";
import { parsePlacementReply } from "./parse-placement-reply";
import { readPageLines } from "./read-page-lines";
import type { PageLines, PlacementAnswer } from "./placement-types";

const PLACEMENT_TIMEOUT_MS = 90_000;

// Sends the page text of each readable document and the signers to the AI, and returns what it answered. Scanned documents are
// not sent. Writes the audit entry (counts only) before the call. Any failure of the call, or a reply with no usable places,
// is reported as a reason, so the caller can fall back.
export async function askForPlacements(
  ctx: Ctx,
  envelope: { id: string; title: string },
  documents: { id: string; fileName: string }[],
  signers: { id: string; name: string; role: string | null }[],
): Promise<
  | { ok: true; answer: PlacementAnswer; unreadable: string[] }
  | { ok: false; reason: "UNREADABLE" | "FAILED" | "UNUSABLE" | "NO_TEXT" }
> {
  const readable: { ref: string; id: string; pages: PageLines[] }[] = [];
  const unreadable: string[] = [];
  try {
    for (const document of documents) {
      const file = await getEnvelopeDocumentFile(ctx, { envelopeId: envelope.id, envelopeDocumentId: document.id });
      const pages = await readPageLines(file.bytes);
      if (pages.every((page) => page.lines.length === 0)) unreadable.push(document.fileName);
      else readable.push({ ref: "D" + (readable.length + 1), id: document.id, pages });
    }
  } catch (err) {
    // A file that cannot be read (or may not be read by this person) means nothing is sent.
    logger.warn("AI signature placement could not read a document", { error: err instanceof Error ? err.name : "UnknownError" });
    return { ok: false, reason: "UNREADABLE" };
  }
  if (readable.length === 0) return { ok: false, reason: "NO_TEXT" };

  const signerRefs = signers.map((signer, index) => ({ ref: "S" + (index + 1), id: signer.id, name: signer.name, role: signer.role }));
  const built = buildPlacementMessages(
    readable.map((document) => ({ ref: document.ref, pages: document.pages })),
    signerRefs.map((signer) => ({ ref: signer.ref, name: signer.name, role: signer.role })),
  );

  await getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "ESIGNING_AI_PLACEMENT_REQUESTED",
      resource: "esigning",
      resourceId: envelope.id,
      summary:
        "Sent page text to the AI connector to suggest signature places on " +
        envelope.title +
        ": " +
        countNoun(readable.length, "document") +
        ", " +
        countNoun(built.pageCount, "page") +
        ", " +
        countNoun(built.characters, "character") +
        ", " +
        countNoun(signers.length, "signer"),
      after: { documents: readable.length, pages: built.pageCount, characters: built.characters, signers: signers.length },
    }),
  );

  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("The AI did not answer in time.");
      error.name = "PlacementTimeout";
      reject(error);
    }, PLACEMENT_TIMEOUT_MS);
  });
  const call = complete(ctx, { purpose: "signature-placement", messages: built.messages, maxTokens: 4000 });
  call.catch(() => undefined); // a late failure after the limit is already handled
  let text: string;
  try {
    text = (await Promise.race([call, limit])).text;
  } catch (err) {
    // Only the error's name is logged: the provider's text can echo the document.
    logger.warn("AI signature placement failed", { error: err instanceof Error ? err.name : "UnknownError" });
    return { ok: false, reason: "FAILED" };
  } finally {
    clearTimeout(timer);
  }

  const proposals = parsePlacementReply(text);
  if (!proposals || proposals.length === 0) return { ok: false, reason: "UNUSABLE" };

  const answerDocuments = new Map(
    readable.map((document) => {
      const sent = new Set(built.sent.find((entry) => entry.ref === document.ref)?.pageNumbers ?? []);
      const pages = new Map(
        document.pages.filter((page) => sent.has(page.pageNumber)).map((page) => [page.pageNumber, { width: page.width, height: page.height }]),
      );
      return [document.ref, { id: document.id, pages }] as const;
    }),
  );
  return {
    ok: true,
    answer: { proposals, documents: answerDocuments, signers: new Map(signerRefs.map((signer) => [signer.ref, signer.id])) },
    unreadable,
  };
}

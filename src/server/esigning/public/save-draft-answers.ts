// Saves a signer's answers as drafts while they work. A draft is never a signature: sign replaces these rows with the
// final ones. Saves run under the envelope's signing lock, and a save whose revision is not newer than the stored one
// is refused, so a slow earlier save that lands late cannot overwrite newer answers.
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { discardDraftFiles } from "./discard-draft-files";
import { draftValue } from "./draft-value";
import { DRAFT_FILE_PREFIX, MAX_DRAFT_TEXT } from "./draft-value-where";
import { loadDraftPictureFiles } from "./load-draft-picture-files";
import { loadSigningSession } from "./load-signing-session";
import { readDraftPicture, type DraftImage, type DraftPicture } from "./read-draft-picture";
import { signerCtx } from "./signer-ctx";
import { takeSigningLock } from "./take-signing-lock";

export interface SaveDraftInput {
  envelopeId: string;
  recipientId: string;
  accessVerified: boolean;
  revision: number;
  fields: Record<string, string>;
  signature: DraftImage;
  initials: DraftImage;
  now: Date;
}

export type SaveDraftResult = { kind: "saved" | "stale"; revision: number };

type PictureKind = "SIGNATURE" | "INITIALS";
interface TxOutcome {
  result: SaveDraftResult;
  obsolete: string[];
}

const PICTURE_NAMES: Record<PictureKind, string> = { SIGNATURE: "signature", INITIALS: "initials" };
const PICTURE_TYPES = ["SIGNATURE", "INITIALS"];

// Stores or keeps the drafts of one signer's answers. Throws a ConflictError when the signer may not save now.
export async function saveDraftAnswers(ctx: Ctx, input: SaveDraftInput): Promise<SaveDraftResult> {
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: input.accessVerified, now: input.now });
  if (session.state !== "sign") throw new ConflictError("This document is not ready to sign.");
  const sctx = signerCtx(ctx, session.recipient.name);
  const fields = session.documents.flatMap((doc) => doc.fields);
  // A signature or initials box has an answer too: whether the current picture has been applied to it.
  const answerIds = new Set(fields.filter((f) => f.type !== "DATE_SIGNED").map((f) => f.id));
  const answers: Record<string, string> = {};
  for (const [id, value] of Object.entries(input.fields)) {
    if (!answerIds.has(id)) continue;
    if (value.length > MAX_DRAFT_TEXT) throw new ValidationError("An answer is too long.");
    answers[id] = value;
  }
  const wanted: Record<PictureKind, boolean> = {
    SIGNATURE: fields.some((f) => f.type === "SIGNATURE"),
    INITIALS: fields.some((f) => f.type === "INITIALS"),
  };
  // A picture for a kind the signer has no field for is ignored.
  const pictures: Record<PictureKind, DraftPicture> = {
    SIGNATURE: readDraftPicture(wanted.SIGNATURE ? input.signature : undefined),
    INITIALS: readDraftPicture(wanted.INITIALS ? input.initials : undefined),
  };
  // Files stored by this call. They are discarded again unless the transaction keeps them.
  const storedNow: string[] = [];
  const storePicture = async (kind: PictureKind, bytes: Uint8Array): Promise<string> => {
    const file = await storeFile(sctx, { name: DRAFT_FILE_PREFIX + PICTURE_NAMES[kind] + ".png", mimeType: "image/png", bytes });
    storedNow.push(file.id);
    return file.id;
  };
  // Before the lock: a picture whose bytes match the current draft keeps that file; any other picture is stored now.
  const before = await loadDraftPictureFiles(getScopedDb(ctx), input.recipientId);
  const early: Record<PictureKind, string | null> = { SIGNATURE: null, INITIALS: null };
  try {
    for (const kind of ["SIGNATURE", "INITIALS"] as const) {
      const picture = pictures[kind];
      if (picture.mode !== "new") continue;
      const current = before[kind];
      early[kind] = current && current.sha256 === picture.sha256 ? current.id : await storePicture(kind, picture.bytes);
    }
    const outcome = await getScopedDb(ctx).$transaction(async (tx: ScopedTx): Promise<TxOutcome> => {
      await takeSigningLock(tx, input.envelopeId);
      const [envelope] = await tx.$queryRaw<{ id: string; title: string; status: string; expiresAt: Date | null }[]>`
        SELECT id, title, status, "expiresAt" FROM "EsigningEnvelope"
        WHERE id = ${input.envelopeId} AND "workspaceId" = ${ctx.workspaceId} FOR NO KEY UPDATE`;
      if (!envelope || (envelope.status !== "SENT" && envelope.status !== "IN_PROGRESS")) {
        throw new ConflictError("This document is no longer open for signing.");
      }
      if (envelope.expiresAt !== null && envelope.expiresAt.getTime() <= input.now.getTime()) {
        throw new ConflictError("This document is no longer open for signing.");
      }
      const recipient = await tx.esigningEnvelopeRecipient.findFirst({
        where: { id: input.recipientId, workspaceId: ctx.workspaceId, envelopeId: input.envelopeId },
        select: { removedAt: true, status: true, consentedAt: true, sessionVersion: true },
      });
      if (
        !recipient ||
        recipient.removedAt ||
        recipient.status === "SIGNED" ||
        recipient.status === "DECLINED" ||
        recipient.consentedAt === null ||
        recipient.sessionVersion !== session.recipient.sessionVersion
      ) {
        throw new ConflictError("This document is not ready to sign.");
      }
      const existing = await tx.esigningDocumentFieldValue.findMany({
        where: { recipientId: input.recipientId },
        select: { fieldDefinitionId: true, value: true, revision: true, signatureFileId: true },
      });
      const current = existing.reduce((max, row) => Math.max(max, row.revision), 0);
      if (input.revision <= current) return { result: { kind: "stale", revision: current }, obsolete: storedNow };
      // A save from another device may have replaced the draft file seen above: keep it only if it is still the draft.
      const now = await loadDraftPictureFiles(tx, input.recipientId);
      const finalFile: Record<PictureKind, string | null> = { SIGNATURE: null, INITIALS: null };
      const obsolete: string[] = [];
      for (const kind of ["SIGNATURE", "INITIALS"] as const) {
        const picture = pictures[kind];
        const old = now[kind];
        if (picture.mode === "keep") finalFile[kind] = old?.id ?? null;
        if (picture.mode === "new") {
          const kept = early[kind];
          // A file stored above is fresh. A file kept above is used only while it is still the draft.
          const usable = kept !== null && (kept !== before[kind]?.id || old?.id === kept);
          finalFile[kind] = usable ? kept : await storePicture(kind, picture.bytes);
        }
        if (old && old.id !== finalFile[kind]) obsolete.push(old.id);
      }
      const fieldRows = new Map(existing.map((row) => [row.fieldDefinitionId, row]));
      const writes = fields.filter((f) => f.type !== "DATE_SIGNED");
      for (const field of writes) {
        const kind: PictureKind | null = field.type === "SIGNATURE" || field.type === "INITIALS" ? field.type : null;
        const posted = answers[field.id];
        const stored = fieldRows.get(field.id);
        // A row with a picture and a null value is from before boxes were signed one at a time: it meant applied.
        const applied = posted !== undefined ? posted === "on" : Boolean(stored?.signatureFileId) && stored?.value !== "";
        const value = PICTURE_TYPES.includes(field.type) ? (applied ? "on" : "") : draftValue(field.type, posted, stored?.value ?? null);
        const signatureFileId = kind !== null ? finalFile[kind] : null;
        const row = {
          value,
          signatureFileId,
          revision: input.revision,
          filledAt: input.now,
          signedAt: null,
          finalizedAt: null,
        };
        await tx.esigningDocumentFieldValue.upsert({
          where: { fieldDefinitionId_recipientId: { fieldDefinitionId: field.id, recipientId: input.recipientId } },
          create: { ...row, workspaceId: ctx.workspaceId, fieldDefinitionId: field.id, recipientId: input.recipientId },
          update: row,
        });
      }
      // One entry for this signer's first save. Rows alone do not say: a signer carried over from the old system has some.
      const logged = await tx.auditLog.findFirst({
        where: {
          workspaceId: ctx.workspaceId,
          action: "ESIGNING_PROGRESS_SAVED",
          resourceId: input.envelopeId,
          after: { path: ["recipientId"], equals: input.recipientId },
        },
        select: { id: true },
      });
      if (!logged && writes.length > 0) {
        await writeAudit(tx, sctx, {
          action: "ESIGNING_PROGRESS_SAVED",
          resource: "esigning",
          resourceId: input.envelopeId,
          summary: "A signer saved progress on envelope " + envelope.title,
          after: { recipientId: input.recipientId },
        });
      }
      const kept = [finalFile.SIGNATURE, finalFile.INITIALS];
      return {
        result: { kind: "saved", revision: input.revision },
        obsolete: [...obsolete, ...storedNow.filter((id) => !kept.includes(id))],
      };
    });
    await discardDraftFiles(sctx, outcome.obsolete);
    return outcome.result;
  } catch (err) {
    await discardDraftFiles(sctx, storedNow);
    throw err;
  }
}

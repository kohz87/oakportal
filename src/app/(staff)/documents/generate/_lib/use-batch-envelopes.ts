"use client";

import { useRef, useState } from "react";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { makeBatchEnvelopeAction } from "../actions/make-batch-envelope-action";
import { changedMessage } from "./changed-message";
import type { StopKind } from "./envelope-actions";
import type { CreateBatch } from "./use-create-batch";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached, so it is not known if the envelope was made. Try again: there is never a second one.";

/** How the envelope of one company stands. stop: why there is none, with the documents it is about. seal: after a change, everything as it is now, to take it so. */
export type EnvelopeRow = { status: "making" | "ready" | "stopped"; message: string; envelopeId: string | null; stop: { kind: StopKind; documentIds: string[] } | null; seal: CompanySeal | null };
const NOTHING: Omit<EnvelopeRow, "status"> = { message: "", envelopeId: null, stop: null, seal: null };

// "Create envelope in e-signing": one draft envelope for each company, one after another. One that cannot be made says why and the others go on. Nothing is sent.
export function useBatchEnvelopes(batch: Pick<CreateBatch, "batchId" | "seals" | "rows" | "remake">) {
  const [rows, setRows] = useState<Record<string, EnvelopeRow>>({});
  const [busy, setBusy] = useState(false);
  // State comes one press too late for a double press.
  const pressed = useRef(false);

  const makeOne = async (companyId: string, documents: readonly RunRow[], leftOut: readonly string[], seal: CompanySeal | null): Promise<EnvelopeRow> => {
    const shown = batch.seals[companyId];
    const result = await makeBatchEnvelopeAction({
      batchId: batch.batchId ?? "",
      companyId,
      documentIds: documents.map(({ documentId }) => documentId),
      leftOut: [...leftOut],
      names: Object.fromEntries(documents.map(({ documentId, title }) => [documentId, title])),
      // The page knows its seals by template, because a draft that is made anew has another id.
      seal: seal ?? { signers: shown?.signers ?? null, documents: Object.fromEntries(documents.flatMap(({ templateId, documentId }) => (shown?.documents[templateId] ? [[documentId, shown.documents[templateId]]] : []))) },
    }).catch(() => null);
    if (!result) return { ...NOTHING, status: "stopped", message: LOST_CONTACT, stop: { kind: "unknown", documentIds: [] } };
    if (!result.ok) return { ...NOTHING, status: "stopped", message: result.error, envelopeId: result.envelopeId, stop: { kind: result.stop?.reason ?? "unknown", documentIds: result.stop?.documentIds ?? [] } };
    if (result.status === "changed") return { ...NOTHING, status: "stopped", message: changedMessage(result), stop: { kind: "changed", documentIds: result.changed.map(({ id }) => id) }, seal: result.seal };
    return { ...NOTHING, status: "ready", message: result.notice, envelopeId: result.envelopeId };
  };

  // Gives how each company went; null when a run is on already. how: anew makes the drafts a company stopped at in the place of the lost ones first; take goes by what is there now. leftOut: the documents
  // the person did not tick.
  const make = async (companyIds: readonly string[], how: "again" | "anew" | "take" = "again", leftOut: readonly string[] = []): Promise<Record<string, EnvelopeRow> | null> => {
    if (pressed.current) return null;
    pressed.current = true;
    setBusy(true);
    const done: Record<string, EnvelopeRow> = {};
    try {
      for (const companyId of companyIds) {
        const before = rows[companyId];
        setRows((all) => ({ ...all, [companyId]: { ...NOTHING, status: "making" } }));
        const documents: RunRow[] = [];
        for (const one of (batch.rows ?? []).filter((row) => row.companyId === companyId && !leftOut.includes(row.documentId))) {
          documents.push(how === "anew" && before?.stop?.documentIds.includes(one.documentId) ? await batch.remake(one) : one);
        }
        const unmade = documents.find(({ status }) => status !== "GENERATED");
        const row: EnvelopeRow = unmade
          ? { ...NOTHING, status: "stopped", message: unmade.templateName + ": " + unmade.message, stop: { kind: before?.stop?.kind ?? "unknown", documentIds: [unmade.documentId] } }
          : await makeOne(companyId, documents, leftOut, how === "take" ? (before?.seal ?? null) : null);
        done[companyId] = row;
        setRows((all) => ({ ...all, [companyId]: row }));
      }
      return done;
    } finally {
      pressed.current = false;
      setBusy(false);
    }
  };
  return { rows, busy, make };
}

export type BatchEnvelopes = ReturnType<typeof useBatchEnvelopes>;

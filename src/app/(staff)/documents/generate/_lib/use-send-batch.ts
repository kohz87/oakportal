"use client";

import { useRef, useState } from "react";
import { sendBatchCompanyAction, type SendBatchCompanyInput } from "../actions/send-batch-company-action";
import { sentMessage } from "./sent-message";
import type { CreateBatch } from "./use-create-batch";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached, so it is not known if this went out. Try again: nothing is sent twice.";

/** One company on its way to e-signing. onlyToRead: the templates of a Word file that nobody has to sign. */
export type SendJob = Pick<SendBatchCompanyInput, "companyId" | "signers" | "message" | "inTurn" | "remindEvery" | "send" | "onlyToRead">;
/** changed: these documents have to be looked at first (toLook). elsewhere: the envelope was changed in e-signing, and is finished there. */
export type SendRow = { job: SendJob; status: "waiting" | "sending" | "sent" | "draft" | "elsewhere" | "changed" | "failed"; message: string; envelopeId: string | null; toLook: { id: string; title: string; revision: number }[] };

// Send for signing: makes the drafts as "Save as drafts" does, and hands them to e-signing one company after another. One that fails says why and the others go on.
export function useSendBatch(batch: CreateBatch) {
  const [rows, setRows] = useState<SendRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  // State comes one press too late for a double press.
  const pressed = useRef(false);
  // The changed documents the person looked at here and told to send, as they were shown.
  const looked = useRef<SendRow["toLook"]>([]);

  // One company: nothing goes out while one of its documents is not made, or is not as the person saw it.
  const send = async (job: SendJob, batchId: string, all: readonly RunRow[]): Promise<SendRow> => {
    const put = (next: Pick<SendRow, "status"> & Partial<SendRow>): SendRow => {
      const row = { message: "", envelopeId: null, toLook: [], ...next, job };
      setRows((now) => now?.map((one) => (one.job.companyId === job.companyId ? row : one)) ?? null);
      return row;
    };
    const documents = all.filter((row) => row.companyId === job.companyId);
    const unmade = documents.filter((row) => row.status !== "GENERATED");
    if (unmade.length > 0) return put({ status: "failed", message: unmade.map((row) => row.templateName + ": " + row.message).join(" ") });
    put({ status: "sending" });
    const drafts = documents.map(({ documentId: id, title, revision }) => looked.current.find((one) => one.id === id) ?? { id, title, revision });
    const onlyToRead = documents.flatMap(({ templateId, documentId }) => (job.onlyToRead.includes(templateId) ? [documentId] : []));
    const result = await sendBatchCompanyAction({ ...job, onlyToRead, drafts, batchId }).catch(() => null);
    if (!result) return put({ status: "failed", message: LOST_CONTACT });
    if (!result.ok) return put({ status: "failed", message: result.error, envelopeId: result.envelopeId });
    const { status, envelopeId, changed } = result;
    if (status !== "changed") return put({ status: status === "already" ? "sent" : status, message: sentMessage(result), envelopeId });
    // What the page itself knows of the reason is told, but not once it was looked at.
    const why = changed.flatMap(({ id }) => (looked.current.some((one) => one.id === id) ? [] : (documents.find((row) => row.documentId === id)?.changed ?? [])));
    return put({ status, message: why.length === changed.length ? why.join(" ") : sentMessage(result), toLook: changed });
  };

  // Only one run at a time, however often it is pressed.
  const alone = async <T,>(work: () => Promise<T>): Promise<T | null> => {
    if (pressed.current) return null;
    pressed.current = true;
    setBusy(true);
    try {
      return await work();
    } finally {
      pressed.current = false;
      setBusy(false);
    }
  };

  // Gives how each company went; null when nothing was started.
  const run = (jobs: readonly SendJob[], sendKey: string) =>
    alone(async () => {
      const made = await batch.create(sendKey);
      if (!made) return null;
      setRows(jobs.map((job) => ({ job, status: "waiting", message: "", envelopeId: null, toLook: [] })));
      const done: SendRow[] = [];
      for (const job of jobs) done.push(await send(job, made.batchId, made.rows));
      return done;
    });

  // One company once more: its documents that failed are made first. One whose documents were shown because they had changed goes out as they were shown.
  const again = (row: SendRow) =>
    alone(async () => {
      const { batchId, rows: made } = batch;
      if (!batchId || !made) return null;
      looked.current = [...looked.current.filter(({ id }) => !row.toLook.some((one) => one.id === id)), ...row.toLook];
      setRows((all) => all?.map((one) => (one.job.companyId === row.job.companyId ? { ...one, status: "sending", message: "", toLook: [] } : one)) ?? null);
      const documents: RunRow[] = [];
      for (const one of made.filter(({ companyId }) => companyId === row.job.companyId)) documents.push(one.status === "GENERATED" ? one : await batch.retry(one));
      return send(row.job, batchId, documents);
    });

  return { rows, busy, run, again };
}

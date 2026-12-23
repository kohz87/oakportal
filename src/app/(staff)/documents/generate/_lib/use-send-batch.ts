"use client";

import { useRef, useState } from "react";
import { sendBatchCompanyAction, type SendBatchCompanyInput } from "../actions/send-batch-company-action";
import { sentMessage } from "./sent-message";
import type { CreateBatch } from "./use-create-batch";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached, so it is not known if this went out. Try again: nothing is sent twice.";

/** One company on its way to e-signing. */
export type SendJob = Pick<SendBatchCompanyInput, "companyId" | "signers" | "message" | "inTurn" | "remindEvery" | "send">;
export type SendRow = { job: SendJob; status: "waiting" | "sending" | "sent" | "draft" | "failed"; message: string; envelopeId: string | null };

// Send for signing: makes the drafts as "Save as drafts" does, and hands them to e-signing one company after another. One that fails says why and the others go on.
export function useSendBatch(batch: CreateBatch) {
  const [rows, setRows] = useState<SendRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  // State comes one press too late for a double press.
  const pressed = useRef(false);

  // One company: nothing goes out while one of its documents is not made.
  const send = async (job: SendJob, batchId: string, documents: readonly RunRow[]): Promise<SendRow> => {
    const put = (next: Omit<SendRow, "job">): SendRow => {
      setRows((all) => all?.map((row) => (row.job.companyId === job.companyId ? { job, ...next } : row)) ?? null);
      return { job, ...next };
    };
    const unmade = documents.filter((row) => row.companyId === job.companyId && row.status !== "GENERATED");
    if (unmade.length > 0) return put({ status: "failed", message: unmade.map((row) => row.templateName + ": " + row.message).join(" "), envelopeId: null });
    put({ status: "sending", message: "", envelopeId: null });
    const result = await sendBatchCompanyAction({ ...job, batchId }).catch(() => null);
    if (!result) return put({ status: "failed", message: LOST_CONTACT, envelopeId: null });
    if (!result.ok) return put({ status: "failed", message: result.error, envelopeId: result.envelopeId });
    return put({ status: result.status === "draft" ? "draft" : "sent", message: sentMessage(result), envelopeId: result.envelopeId });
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
      setRows(jobs.map((job) => ({ job, status: "waiting", message: "", envelopeId: null })));
      const done: SendRow[] = [];
      for (const job of jobs) done.push(await send(job, made.batchId, made.rows));
      return done;
    });

  // One company once more: its documents that failed are made first.
  const again = (row: SendRow) =>
    alone(async () => {
      const { batchId, rows: made } = batch;
      if (!batchId || !made) return;
      setRows((all) => all?.map((one) => (one.job.companyId === row.job.companyId ? { ...one, status: "sending", message: "" } : one)) ?? null);
      const documents: RunRow[] = [];
      for (const one of made.filter(({ companyId }) => companyId === row.job.companyId)) documents.push(one.status === "GENERATED" ? one : await batch.retry(one));
      await send(row.job, batchId, documents);
    });

  return { rows, busy, run, again };
}

"use client";

import { useRef, useState } from "react";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { sendBatchCompanyAction, type SendBatchCompanyInput } from "../actions/send-batch-company-action";
import type { StopKind } from "./send-actions";
import { sentMessage } from "./sent-message";
import type { CreateBatch } from "./use-create-batch";
import type { SignPlan } from "./use-sign-plans";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached, so it is not known if this went out. Try again: nothing is sent twice.";

/** One company on its way to e-signing: what the page showed of it and what was chosen. Its documents, also those of the seal and of a Word file nobody has to sign (onlyToRead), are named by template. */
export type SendJob = Pick<SendBatchCompanyInput, "companyId" | "message" | "inTurn" | "remindEvery" | "send" | "onlyToRead"> & Pick<SignPlan, "signers" | "documents"> & { seal: CompanySeal };
/** changed: something has to be looked at first (toLook; signersChanged), and job is what goes once it was. stop: why it failed, with the documents it is about. left: the person goes on without it. */
export type SendRow = {
  job: SendJob;
  status: "waiting" | "sending" | "sent" | "voided" | "declined" | "expired" | "draft" | "elsewhere" | "changed" | "failed" | "left";
  message: string;
  envelopeId: string | null;
  toLook: { id: string; title: string; revision: number }[];
  signersChanged: boolean;
  stop: { kind: StopKind; documentIds: string[] } | null;
};
const NOTHING: Omit<SendRow, "job" | "status"> = { message: "", envelopeId: null, toLook: [], signersChanged: false, stop: null };

// Send for signing: makes the drafts as "Save as drafts" does, and hands them to e-signing one company after another. One that fails says why and the others go on.
export function useSendBatch(batch: CreateBatch) {
  const [rows, setRows] = useState<SendRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  // State comes one press too late for a double press.
  const pressed = useRef(false);
  const put = (row: SendRow): SendRow => {
    setRows((now) => now?.map((one) => (one.job.companyId === row.job.companyId ? row : one)) ?? null);
    return row;
  };

  // One company: nothing goes out while one of its documents is not made, or anything is not as the seal of its job says.
  const send = async (job: SendJob, batchId: string, all: readonly RunRow[]): Promise<SendRow> => {
    const documents = all.filter((row) => row.companyId === job.companyId);
    const unmade = documents.filter((row) => row.status !== "GENERATED");
    if (unmade.length > 0) return put({ ...NOTHING, job, status: "failed", message: unmade.map((row) => row.templateName + ": " + row.message).join(" "), stop: { kind: "unmade", documentIds: [] } });
    put({ ...NOTHING, job, status: "sending" });
    const { companyId, message, inTurn, remindEvery, send: go } = job;
    const result = await sendBatchCompanyAction({
      batchId, companyId, message, inTurn, remindEvery, send: go,
      signers: job.signers.map(({ key, email }) => ({ key, email: email.trim() })),
      onlyToRead: documents.flatMap(({ templateId, documentId }) => (job.onlyToRead.includes(templateId) ? [documentId] : [])),
      seal: { signers: job.seal.signers, documents: Object.fromEntries(documents.map(({ templateId, documentId }) => [documentId, job.seal.documents[templateId] ?? {}])) },
    }).catch(() => null);
    if (!result) return put({ ...NOTHING, job, status: "failed", message: LOST_CONTACT, stop: { kind: "unknown", documentIds: [] } });
    if (!result.ok) return put({ ...NOTHING, job, status: "failed", message: result.error, envelopeId: result.envelopeId, stop: { kind: result.stop?.reason ?? "unknown", documentIds: result.stop?.documentIds ?? [] } });
    const { status, envelopeId, changed } = result;
    if (status !== "changed") return put({ ...NOTHING, job, status: status === "already" ? "sent" : status, message: sentMessage(result), envelopeId });
    const now = result.now!;
    const template = (id: string) => documents.find((row) => row.documentId === id)!.templateId;
    // An email typed here stays with its signer, unless their record changed.
    const emailOf = (key: string) => (job.seal.signers["signer " + key]?.mark === now.seal.signers["signer " + key]?.mark ? job.signers.find((one) => one.key === key)?.email : undefined);
    const next: SendJob = {
      ...job,
      signers: now.signers.map((one) => ({ ...one, email: emailOf(one.key) ?? one.email, documentIds: one.documentIds.map(template) })),
      documents: now.documents.map((one) => ({ ...one, id: template(one.id) })),
      seal: { signers: now.seal.signers, documents: Object.fromEntries(Object.entries(now.seal.documents).map(([id, seal]) => [template(id), seal])) },
    };
    return put({ ...NOTHING, job: next, status, message: sentMessage(result), toLook: changed, signersChanged: now.what.length > 0 });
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
      setRows(jobs.map((job) => ({ ...NOTHING, job, status: "waiting" })));
      const done: SendRow[] = [];
      for (const job of jobs) done.push(await send(job, made.batchId, made.rows));
      return done;
    });

  // One company once more: its documents that failed are made first. anew: those it stopped at are made in the place of the lost ones. esign: it is made ready in e-signing, and not sent.
  const again = (row: SendRow, how: "again" | "anew" | "esign" = "again") =>
    alone(async () => {
      const { batchId, rows: made } = batch;
      if (!batchId || !made) return null;
      put({ ...NOTHING, job: row.job, status: "sending" });
      const documents: RunRow[] = [];
      for (const one of made.filter(({ companyId }) => companyId === row.job.companyId)) {
        if (how === "anew" && row.stop?.documentIds.includes(one.documentId)) documents.push(await batch.remake(one));
        else documents.push(one.status === "GENERATED" ? one : await batch.retry(one));
      }
      return send(how === "esign" ? { ...row.job, send: false } : row.job, batchId, documents);
    });

  const leave = (row: SendRow) => void put({ ...row, status: "left", message: row.message === LOST_CONTACT ? "Left out. It may have gone out already: look in E-signing." : "Left out. Its drafts stay in Generated documents.", toLook: [], stop: null });
  const setEmail = (row: SendRow, key: string, email: string) => void put({ ...row, job: { ...row.job, signers: row.job.signers.map((one) => (one.key === key ? { ...one, email } : one)) } });
  return { rows, busy, run, again, leave, setEmail };
}

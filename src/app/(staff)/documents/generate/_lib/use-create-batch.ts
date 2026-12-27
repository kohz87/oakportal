"use client";

import { useState } from "react";
import type { SeenDraft } from "@/server/generation/drafts/claim-wizard-draft";
import { renewBatchItemAction } from "../actions/renew-batch-item-action";
import { remakeBatchDraftAction } from "../actions/remake-batch-draft-action";
import type { StartBatchInput } from "../actions/start-generation-batch-action";
import { checkBatch, type BatchAnswer } from "./check-batch";
import { companiesShown } from "./companies-shown";
import type { DocumentAt } from "./document-at";
import { documentAtKey } from "./document-at-key";
import { dropSectionTicks } from "./drop-section-ticks";
import { masterPayload } from "./master-payload";
import type { DraftClash } from "./draft-clash-result";
import { LOST_CONTACT } from "./lost-contact-text";
import { newSendKey } from "./new-send-key";
import { readPageSeals, type PageSeals } from "./read-page-seals";
import { runBatchItem } from "./run-batch-item";
import { runGenerationBatch } from "./run-generation-batch";
import { setupInput } from "./setup-input";
import { setupBlockers } from "./setup-blockers";
import type { useToldStop } from "./use-told-stop";
import type { SetupDocuments } from "./use-setup-documents";
import { wasOpened } from "./was-opened";
import type { RunRow, WizardState } from "./wizard-types";

export interface CreateBatchOptions {
  latest: () => WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
  documents: SetupDocuments;
  /** The document on the screen. */
  at: DocumentAt | null;
  /** The draft the batch is kept in, at its last save; null when there is none. */
  draft: () => Promise<SeenDraft | null>;
  /** This person may make envelopes of the documents next. */
  canSend: boolean;
  templateName: (id: string) => string;
  companyName: (id: string) => string;
  /** The words a template asks a field with. */
  questionLabel: (templateId: string, key: string) => string;
  /** The page goes to the document something is wrong with. */
  onShow: (at: DocumentAt) => void;
  /** Says beside Generate what it was answered with. */
  tell: ReturnType<typeof useToldStop>["tell"];
  /** The batch exists now, and its saved draft is gone. */
  onStarted: () => void;
  /** It could not be started: the draft goes on, unless another window was first with it (clash). */
  onStopped: (clash?: DraftClash) => void;
}

// Generate: reads what may have moved, stops with a message when something needs a look, and then makes the drafts one by one. Every document somebody opened is
// sent as its page shows it; the server makes each again from the same answers and takes the page only as an edit of that.
export function useCreateBatch({ latest, change, documents, at, draft, canSend, templateName, companyName, questionLabel, onShow, tell, onStarted, onStopped }: CreateBatchOptions) {
  const [rows, setRows] = useState<RunRow[] | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [phase, setPhase] = useState<"open" | "checking" | "running" | "finished">("open");
  const [seals, setSeals] = useState<PageSeals>({});
  // The documents made though nobody ever opened them (wasOpened), by documentAtKey.
  const [unopened, setUnopened] = useState<string[]>([]);

  // The companies somebody saw something of. The rest was only read to say how it stands.
  const shown = () => companiesShown(latest(), documents.opened(), documents.drawn());

  // A document as its page shows it. One of a company nobody opened, or of a Word file, has no page to send.
  const shownOf = ({ companyId, templateId }: DocumentAt): string | undefined => {
    const one = shown()[companyId]?.documents.find((known) => known.templateId === templateId);
    return one && !one.word ? JSON.stringify(one.live) : undefined;
  };

  // The words of the page, which a document nobody opened has from its template.
  const labelOf = ({ companyId, templateId }: DocumentAt, key: string): string => {
    const fields = documents.opened()[companyId]?.documents.find((known) => known.templateId === templateId)?.live.state.fields ?? {};
    return Object.hasOwn(fields, key) ? fields[key]!.label : questionLabel(templateId, key);
  };

  const blockers = () => setupBlockers(latest(), documents.opened(), { company: companyName, template: templateName });
  // Settled once the server answered again, whatever it was asked.
  const untilAnswered = (text: string): BatchAnswer => {
    const since = documents.readings();
    return { stop: { text, to: null }, isSettled: () => documents.readings() > since };
  };
  // What has to be looked at first (checkBatch), or null when the batch may start; then the seals of what the page shows are read for its envelopes.
  const check = async (): Promise<BatchAnswer | null> => {
    const answer = await checkBatch({ latest, documents, at, companyName, templateName, onShow });
    if (answer) return answer;
    const state = latest();
    const all = state.companyIds.flatMap((companyId) => state.templateIds.map((templateId) => ({ companyId, templateId })));
    setUnopened(all.filter((to) => !wasOpened(state, to, documents.viewOf(to).view)).map(documentAtKey));
    if (!canSend) return null;
    const read = await readPageSeals(state, shown());
    if (typeof read === "string") return untilAnswered(read);
    setSeals(read);
    return null;
  };

  // Makes the documents, as drafts. By the key of the batch (sendKey), which the server starts once, from the draft at the version this page has.
  const create = async (): Promise<void> => {
    if (phase !== "open") return;
    setPhase("checking");
    tell(null);
    documents.keepWording();
    const answer = await check().catch(() => untilAnswered(LOST_CONTACT));
    if (answer) {
      tell(answer.stop, answer.isSettled);
      return setPhase("open");
    }
    const { templateIds, companyIds, masterValues, companyAnswers, personAnswers, people, own, sectionTicks, versions, sendKey } = latest();
    const input: StartBatchInput = { templateIds, companyIds, masterValues: masterPayload(documents.keysNow(), masterValues), companyAnswers, personAnswers, people, own, sections: sectionTicks, templateVersions: versions, fillDefaults: true, draft: (await draft()) ?? undefined, sendKey: sendKey ?? newSendKey() };
    const outcome = await runGenerationBatch(input, { shownOf, labelOf }, (next, id) => {
      setRows(next);
      setBatchId(id);
      setPhase("running");
    });
    if (!outcome.ok) {
      onStopped(outcome.clash);
      // The page has a line of its own for a clash.
      if (!outcome.clash) {
        // Something changed since the check: read again, the page may name it with its place.
        for (const companyId of latest().companyIds) await documents.read(companyId);
        if (blockers().length === 0) tell({ text: outcome.error, to: null });
      }
      return setPhase("open");
    }
    setPhase("finished");
    onStarted();
  };

  // One draft that failed, once more: its document is read again first, so that it is made from the records as they are now, with the words somebody wrote.
  const retry = async (row: RunRow): Promise<RunRow> => {
    if (phase !== "finished" || !batchId) return row;
    const put = (next: Partial<RunRow>): RunRow => {
      setRows((all) => all?.map((one) => (one.itemId === row.itemId ? { ...one, documentId: row.documentId, ...next } : one)) ?? null);
      return { ...row, ...next };
    };
    put({ status: "GENERATING", message: "", templateNow: undefined });
    const problem = shown()[row.companyId] ? await documents.read(row.companyId) : null;
    if (problem) return put({ status: "FAILED", message: problem });
    const page = shownOf(row);
    return put(await runBatchItem({ batchId, itemId: row.itemId, ...(page === undefined ? {} : { shown: page }) }, (key) => labelOf(row, key)));
  };

  // One draft that can't be made from the text its batch was started with: made from its template as it is now, with every answer, everybody picked and what was written. ask when what somebody wrote does not fit that text, with the sections that can't print beside it, by name: then
  // nothing changed, and it is made without those words only when asked again with anew.
  const renew = async (row: RunRow, anew = false): Promise<{ ask: string[] } | "done"> => {
    const { companyId, templateId, itemId, templateNow } = row;
    if (phase !== "finished" || !batchId || templateNow === undefined) return "done";
    const put = (next: Partial<RunRow>) => setRows((all) => all?.map((one) => (one.itemId === itemId ? { ...one, ...next } : one)) ?? null);
    const fail = (message: string) => (put({ status: "FAILED", message, templateNow }), "done" as const);
    put({ status: "GENERATING", message: "" });
    const seen = latest().versions[templateId];
    const at = (version: number | undefined) => change((now) => ({ ...now, versions: { ...now.versions, ...(version === undefined ? {} : { [templateId]: version }) } }));
    at(templateNow);
    if (shown()[companyId]) {
      if (anew) documents.forget((one) => one.companyId === companyId && one.templateId === templateId);
      let problem = await documents.read(companyId);
      // Switches of sections the text does not have any more mean nothing now.
      const gone = documents.opened()[companyId]?.problems.flatMap((one) => (one.sectionId && one.templateId === templateId ? [one.sectionId] : [])) ?? [];
      if (!problem && gone.length > 0) {
        change((now) => dropSectionTicks(now, row, gone));
        problem = await documents.read(companyId);
      }
      if (problem) return fail(problem);
      const read = documents.opened()[companyId]?.documents.find((one) => one.templateId === templateId);
      if (read?.lost) {
        at(seen);
        await documents.read(companyId);
        put({ status: "FAILED", message: row.message, templateNow });
        return { ask: read.unprintable ?? [] };
      }
    }
    const answers = { ...setupInput(latest(), companyId, documents.keysNow()), fillDefaults: true as const };
    const renewed = await renewBatchItemAction({ batchId, itemId, answers }).catch(() => null);
    if (!renewed?.ok) return fail(renewed?.error ?? LOST_CONTACT);
    const page = shownOf(row);
    put({ templateNow: undefined, ...(await runBatchItem({ batchId, itemId, ...(page === undefined ? {} : { shown: page }) }, (key) => labelOf(row, key))) });
    return "done";
  };

  // One draft anew, in the place of one that is in the recycle bin or whose file is lost.
  const remake = async (row: RunRow): Promise<RunRow> => {
    const next = await remakeBatchDraftAction({ batchId: batchId ?? "", documentId: row.documentId }).catch(() => null);
    return next?.ok ? retry({ ...row, documentId: next.documentId }) : { ...row, status: "FAILED", message: next?.error ?? LOST_CONTACT };
  };

  return { rows, batchId, phase, seals, unopened, create, retry, renew, remake };
}

export type CreateBatch = ReturnType<typeof useCreateBatch>;

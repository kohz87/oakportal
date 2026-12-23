"use client";

import { useState } from "react";
import { joinNames } from "@/lib/labels/join-names";
import type { StartBatchInput } from "../actions/start-generation-batch-action";
import { changedTemplates } from "./changed-templates";
import type { DocumentAt } from "./document-at";
import { firstNotReady } from "./first-not-ready";
import { masterPayload } from "./master-payload";
import { movedMessage } from "./moved-message";
import { runBatchItem } from "./run-batch-item";
import { runGenerationBatch } from "./run-generation-batch";
import { setupBlockers } from "./setup-blockers";
import type { SetupDocuments } from "./use-setup-documents";
import type { RunRow, WizardState } from "./wizard-types";

export const FILL_IN_FIRST = "Fill in the orange fields first. Then it can be sent.";

export interface CreateBatchOptions {
  latest: () => WizardState;
  documents: SetupDocuments;
  /** The document on the screen. */
  at: DocumentAt | null;
  draftId: string | null;
  templateName: (id: string) => string;
  companyName: (id: string) => string;
  /** The words a template asks a field with. */
  questionLabel: (templateId: string, key: string) => string;
  /** The page goes to the document something is wrong with. blank: to its first blank. */
  onShow: (at: DocumentAt, blank?: boolean) => void;
  /** The batch exists now, and its saved draft is gone. */
  onStarted: () => void;
}

// Create: reads what may have moved, stops with a message when something needs a look, and then makes the drafts one by one. Every document somebody opened is
// sent as its page shows it; the server makes each again from the same answers and takes the page only as an edit of that.
export function useCreateBatch({ latest, documents, at, draftId, templateName, companyName, questionLabel, onShow, onStarted }: CreateBatchOptions) {
  const [rows, setRows] = useState<RunRow[] | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [phase, setPhase] = useState<"open" | "checking" | "running" | "finished">("open");
  const [error, setError] = useState<string | null>(null);

  // A document as its page shows it. One nobody opened, or of a Word file, has no page to send.
  const shownOf = ({ companyId, templateId }: DocumentAt): string | undefined => {
    const one = documents.opened()[companyId]?.documents.find((known) => known.templateId === templateId);
    return one && !one.word ? JSON.stringify(one.live) : undefined;
  };

  // The words of the page, which a document nobody opened has from its template.
  const labelOf = ({ companyId, templateId }: DocumentAt, key: string): string => {
    const fields = documents.opened()[companyId]?.documents.find((known) => known.templateId === templateId)?.live.state.fields ?? {};
    return Object.hasOwn(fields, key) ? fields[key]!.label : questionLabel(templateId, key);
  };

  const nameOf = (at: DocumentAt) => templateName(at.templateId) + " for " + companyName(at.companyId);

  // What has to be looked at first, in words, or null when the batch may start. toSend: it goes for signing, so every document is read, none may have a blank, and one that shows
  // something else than the person saw is shown to them first.
  const check = async (toSend: boolean): Promise<string | null> => {
    const seen = changedTemplates(latest(), documents.opened());
    // The records may have moved since the page was read. A company nobody opened is made from the answers alone, unless a draft brought wording for it.
    for (const companyId of latest().companyIds) {
      const known = documents.opened()[companyId];
      // One that is current is not read again: the server refuses a page that is behind the records. A Word file has no page to refuse.
      if (companyId !== at?.companyId && (known ? documents.isCurrent(companyId) && !(toSend && known.documents.some(({ word }) => word)) : !toSend && !latest().wording[companyId])) continue;
      const problem = await documents.read(companyId);
      if (problem) return companyName(companyId) + ": " + problem;
    }
    const state = latest();
    for (const companyId of state.companyIds) {
      const lost = documents.opened()[companyId]?.documents.find((one) => one.lost);
      if (!lost) continue;
      onShow({ companyId, templateId: lost.templateId });
      return "What you wrote in " + nameOf({ companyId, templateId: lost.templateId }) + " does not fit its text any more. Look at it before you create the drafts.";
    }
    const changed = changedTemplates(state, documents.opened()).filter((id) => !seen.includes(id));
    if (changed.length > 0) return joinNames(changed.map(templateName)) + " changed in Setup just now. Read it again above, or press the button once more to use the text you see.";
    const [first, ...more] = setupBlockers(state, documents.opened(), companyName);
    if (first) return "Fix this first: " + first + (more.length > 0 ? " And " + more.length + " more." : "");
    if (!toSend) return null;
    const open = firstNotReady(state, documents.opened());
    if (!open) return seenAll();
    onShow(open.at, open.made);
    return open.made ? FILL_IN_FIRST : nameOf(open.at) + " cannot be made yet, so nothing can be sent.";
  };

  // Leads to the first document that shows something else than the person saw last; null when they saw them all.
  const seenAll = (): string | null => {
    const moved = documents.moved().find(({ companyId, templateId }) => latest().companyIds.includes(companyId) && latest().templateIds.includes(templateId));
    if (!moved) return null;
    onShow({ companyId: moved.companyId, templateId: moved.templateId });
    documents.saw(moved);
    return movedMessage(moved.what, nameOf(moved));
  };

  // Checks everything; what is wrong is told on the page. True when nothing is.
  const checked = async (toSend: boolean): Promise<boolean> => {
    setPhase("checking");
    setError(null);
    documents.keepWording();
    const problem = await check(toSend).catch(() => "Oakportal could not be reached. Check your connection and try again.");
    setError(problem);
    if (problem) setPhase("open");
    return problem === null;
  };

  // Whether the batch can go for signing as it is.
  const readyToSend = async (): Promise<boolean> => {
    if (phase !== "open" || !(await checked(true))) return false;
    setPhase("open");
    return true;
  };

  // Makes the drafts. sendKey: they go for signing next. Gives the batch and how each draft went; null when it did not start.
  const create = async (sendKey?: string): Promise<{ batchId: string; rows: RunRow[] } | null> => {
    if (phase !== "open" || !(await checked(sendKey !== undefined))) return null;
    const { templateIds, companyIds, masterValues, companyAnswers, personAnswers, people, own, sectionTicks, versions } = latest();
    const input: StartBatchInput = { templateIds, companyIds, masterValues: masterPayload(documents.keysNow(), masterValues), companyAnswers, personAnswers, people, own, sections: sectionTicks, templateVersions: versions, fillDefaults: true, draftId: draftId ?? undefined, ...(sendKey === undefined ? {} : { sendKey }) };
    let made: RunRow[] = [];
    const outcome = await runGenerationBatch(input, { shownOf, labelOf }, (next, id) => {
      made = next;
      setRows(next);
      setBatchId(id);
      setPhase("running");
    });
    if (!outcome.ok) {
      setError(outcome.error);
      setPhase("open");
      return null;
    }
    setPhase("finished");
    onStarted();
    return { batchId: outcome.batchId, rows: made };
  };

  // One draft that failed, once more: its document is read again first, so that it is made from the records as they are now, with the words somebody wrote.
  const retry = async (row: RunRow): Promise<RunRow> => {
    if (phase !== "finished" || !batchId) return row;
    const put = (next: Partial<RunRow>): RunRow => {
      setRows((all) => all?.map((one) => (one.itemId === row.itemId ? { ...one, ...next } : one)) ?? null);
      return { ...row, ...next };
    };
    put({ status: "GENERATING", message: "" });
    const problem = documents.opened()[row.companyId] ? await documents.read(row.companyId) : null;
    if (problem) return put({ status: "FAILED", message: problem });
    const shown = shownOf(row);
    const made = await runBatchItem({ batchId, itemId: row.itemId, ...(shown === undefined ? {} : { shown }) }, (key) => labelOf(row, key));
    // Made from what the records say now, which nobody has seen yet: it is not sent before it was shown.
    const moved = documents.moved().find(({ companyId, templateId }) => companyId === row.companyId && templateId === row.templateId);
    return put(moved ? { ...made, revision: null, changed: movedMessage(moved.what, row.title) } : made);
  };

  return { rows, batchId, phase, error, readyToSend, create, retry };
}

export type CreateBatch = ReturnType<typeof useCreateBatch>;

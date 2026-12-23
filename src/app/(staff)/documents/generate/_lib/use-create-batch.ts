"use client";

import { useState } from "react";
import { joinNames } from "@/lib/labels/join-names";
import type { StartBatchInput } from "../actions/start-generation-batch-action";
import { changedTemplates } from "./changed-templates";
import type { DocumentAt } from "./document-at";
import { masterPayload } from "./master-payload";
import { runBatchItem } from "./run-batch-item";
import { runGenerationBatch } from "./run-generation-batch";
import { setupBlockers } from "./setup-blockers";
import type { SetupDocuments } from "./use-setup-documents";
import type { RunRow, WizardState } from "./wizard-types";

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
  /** The page goes to the document something is wrong with. */
  onShow: (at: DocumentAt) => void;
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

  // What has to be looked at first, in words, or null when the batch may start.
  const check = async (): Promise<string | null> => {
    const seen = changedTemplates(latest(), documents.opened());
    // The records may have moved since the page was read. A company nobody opened is made from the answers alone, unless a draft brought wording for it.
    for (const companyId of latest().companyIds) {
      const known = documents.opened()[companyId] !== undefined;
      if (companyId !== at?.companyId && (known ? documents.isCurrent(companyId) : !latest().wording[companyId])) continue;
      const problem = await documents.read(companyId);
      if (problem) return companyName(companyId) + ": " + problem;
    }
    const state = latest();
    for (const companyId of state.companyIds) {
      const lost = documents.opened()[companyId]?.documents.find((one) => one.lost);
      if (!lost) continue;
      onShow({ companyId, templateId: lost.templateId });
      return "What you wrote in " + templateName(lost.templateId) + " for " + companyName(companyId) + " does not fit its text any more. Look at it before you create the drafts.";
    }
    const changed = changedTemplates(state, documents.opened()).filter((id) => !seen.includes(id));
    if (changed.length > 0) return joinNames(changed.map(templateName)) + " changed in Setup just now. Read it again above, or choose Create once more to use the text you see.";
    const [first, ...more] = setupBlockers(state, documents.opened(), companyName);
    return first ? "Fix this first: " + first + (more.length > 0 ? " And " + more.length + " more." : "") : null;
  };

  const create = async () => {
    if (phase !== "open") return;
    setPhase("checking");
    setError(null);
    documents.keepWording();
    const problem = await check().catch(() => "Oakportal could not be reached. Check your connection and try again.");
    if (problem) {
      setError(problem);
      setPhase("open");
      return;
    }
    const { templateIds, companyIds, masterValues, companyAnswers, personAnswers, people, own, sectionTicks, versions } = latest();
    const input: StartBatchInput = { templateIds, companyIds, masterValues: masterPayload(documents.keysNow(), masterValues), companyAnswers, personAnswers, people, own, sections: sectionTicks, templateVersions: versions, fillDefaults: true, draftId: draftId ?? undefined };
    const outcome = await runGenerationBatch(input, { shownOf, labelOf }, (next, id) => {
      setRows(next);
      setBatchId(id);
      setPhase("running");
    });
    if (!outcome.ok) {
      setError(outcome.error);
      setPhase("open");
      return;
    }
    setPhase("finished");
    onStarted();
  };

  // One draft that failed, once more: its document is read again first, so that it is made from the records as they are now, with the words somebody wrote.
  const retry = async (row: RunRow) => {
    if (phase !== "finished" || !batchId) return;
    const put = (next: Partial<RunRow>) => setRows((all) => all?.map((one) => (one.itemId === row.itemId ? { ...one, ...next } : one)) ?? null);
    put({ status: "GENERATING", message: "" });
    const problem = documents.opened()[row.companyId] ? await documents.read(row.companyId) : null;
    if (problem) return put({ status: "FAILED", message: problem });
    const shown = shownOf(row);
    put(await runBatchItem({ batchId, itemId: row.itemId, ...(shown === undefined ? {} : { shown }) }, (key) => labelOf(row, key)));
  };

  return { rows, batchId, phase, error, create, retry };
}

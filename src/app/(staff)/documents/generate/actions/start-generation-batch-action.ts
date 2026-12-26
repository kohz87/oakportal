"use server";

import { revalidatePath } from "next/cache";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { SeenDraft } from "@/server/generation/drafts/claim-wizard-draft";
import type { OwnAnswers } from "@/server/generation/setup/own-answers-schema";
import { startPageBatch } from "@/server/generation/start-page-batch";
import type { StartedBatchItem } from "@/server/generation/start-generation-batch";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { draftClashResult, type DraftClashFailure } from "../_lib/draft-clash-result";

export interface StartBatchInput {
  templateIds: string[];
  companyIds: string[];
  masterValues: Record<string, string>;
  /** Answers to the Word templates' per-person questions, by company. */
  personAnswers?: Record<string, Record<string, Record<string, Record<string, string>>>>;
  /** Each company's own person and fee answers, by company then question. */
  companyAnswers?: CompanyAnswers;
  /** The sections ticked by hand, for the batch and for single companies. */
  sections?: BatchSectionTicks;
  /** The version of each template the page showed. */
  templateVersions?: Record<string, number>;
  /** Who each company's people lists and single pickers name, by company then list. */
  people?: Record<string, Record<string, string[]>>;
  /** The answers for one document only, by company then template. */
  own?: OwnAnswers;
  /** A company nobody opened gets the defaults its page would have shown. */
  fillDefaults?: boolean;
  /** The saved draft this batch is started from, at the version the page has; it goes with the start. */
  draft?: SeenDraft;
  /** Names the batch: the same key never starts a second one. */
  sendKey: string;
}

// Creates the batch and its draft documents. The wizard then renders each item with generateBatchItemAction.
export async function startGenerationBatchAction(
  input: StartBatchInput,
): Promise<ActionResult<{ batchId: string; items: StartedBatchItem[] }> | DraftClashFailure> {
  try {
    const ctx = await requireCtx();
    const { draft, sendKey, ...batchInput } = input;
    const started = await startPageBatch(ctx, batchInput, sendKey, draft).catch((err: unknown) => draftClashResult(ctx, err, draft?.id).then((clash) => clash ?? Promise.reject(err)));
    if ("clash" in started) return started;
    revalidatePath("/documents/generate");
    revalidatePath("/documents/generated");
    return { ok: true, batchId: started.batchId, items: started.items };
  } catch (err) {
    return mapActionError(err);
  }
}


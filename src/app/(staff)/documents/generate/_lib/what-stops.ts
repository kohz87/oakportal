import { endSentence } from "@/lib/labels/end-sentence";
import type { BatchStop } from "./batch-stop";
import type { DocumentAt } from "./document-at";
import { withShortNames } from "./with-short-names";

export interface WhatStopsOptions {
  /** What the last press of Generate was answered with. */
  told: BatchStop | null;
  /** What the page knows itself (setupBlockers). */
  blockers: readonly BatchStop[];
  /** Two windows had the draft, and nobody said yet which goes on. */
  isClashed: boolean;
  isBusy: boolean;
  /** The names of the companies of the batch. */
  companies: readonly string[];
  /** The document on the screen. */
  at: DocumentAt;
}

/** text: the whole sentence. here: what the bar says instead while the page shows said (useSaidInPage). */
export type ShownStop = Required<Pick<BatchStop, "text" | "short" | "to">> & Pick<BatchStop, "here" | "said"> & { more: number; isTold: boolean };

// What the bar beside Generate says, and whether the button is off: never without a reason that is said there (docs/INVARIANTS.md). Companies go by their short names, unless two of the batch have the same. What is about the document on
// the screen may stand there as a whole sentence, and then the bar only names it (here).
export function whatStops({ told, blockers, isClashed, isBusy, companies, at }: WhatStopsOptions): { reason: string | null; stop: ShownStop | null; blocks: boolean } {
  if (isBusy) return { reason: null, stop: null, blocks: false };
  const reason = isClashed ? "Choose above which draft goes on." : null;
  const first = told ?? blockers[0];
  if (!first) return { reason, stop: null, blocks: false };
  const named = (line: string) => withShortNames(line, companies);
  const isHere = first.here !== undefined && first.to?.companyId === at.companyId && first.to.templateId === at.templateId;
  const text = endSentence(named(first.text));
  return {
    reason,
    stop: { text, ...(isHere ? { here: endSentence(first.here!), said: first.said } : {}), short: isHere ? first.here!.replace(/^Still to settle here/, "To settle") : first.short ? named(first.short) : text, to: first.to, more: blockers.filter((one) => one.text !== first.text).length, isTold: told !== null },
    blocks: blockers.length > 0,
  };
}

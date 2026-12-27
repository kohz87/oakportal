import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { BatchStop } from "./batch-stop";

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
}

// What the bar beside Generate says, and whether the button is off: never without a reason that is said there (docs/INVARIANTS.md). Companies go by their short names, unless two of the batch have the same.
export function whatStops({ told, blockers, isClashed, isBusy, companies }: WhatStopsOptions): { reason: string | null; stop: (Required<BatchStop> & { more: number; isTold: boolean }) | null; blocks: boolean } {
  if (isBusy) return { reason: null, stop: null, blocks: false };
  const reason = isClashed ? "Choose above which draft goes on." : null;
  const first = told ?? blockers[0];
  if (!first) return { reason, stop: null, blocks: false };
  const isAlone = (name: string) => companies.filter((other) => shortCompanyName(other) === shortCompanyName(name)).length === 1;
  const named = (line: string) => companies.filter(isAlone).reduce((said, name) => said.replaceAll(name, shortCompanyName(name)), line);
  const text = named(first.text).replace(/([^.!?…])$/, "$1.");
  return { reason, stop: { text, short: first.short ? named(first.short) : text, to: first.to, more: blockers.filter((one) => one.text !== first.text).length, isTold: told !== null }, blocks: blockers.length > 0 };
}

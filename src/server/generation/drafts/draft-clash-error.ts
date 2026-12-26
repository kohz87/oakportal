import { ConflictError } from "@/lib/errors";

// changed: another window saved the draft since this one read it. gone: its documents were made, or it was discarded.
export type DraftClashKind = "changed" | "gone";

const WORDS: Record<DraftClashKind, string> = {
  changed: "This draft was changed in another window since this page read it.",
  gone: "This draft is not there any more: its documents were made, or it was discarded, in another window.",
};

// A window that is behind may neither write over a draft nor make its documents. The page says what can be done (DraftClashNotice.tsx).
export class DraftClashError extends ConflictError {
  constructor(readonly kind: DraftClashKind) {
    super(WORDS[kind]);
  }
}

import type { EnvelopeStopReason } from "@/server/generation/signing/envelope-stop";

/** changed: something is not as the page showed it. unknown: anything else, a lost connection too. */
export type StopKind = EnvelopeStopReason | "changed" | "unknown";
/** again: the same once more. open: the draft in its editor. take: the documents as they are now. anew: a new draft in the place of a lost one. drafts: Generated documents. restart: Generate
 * documents, from the start. */
export type EnvelopeAction = "again" | "open" | "take" | "anew" | "drafts" | "restart";

const ACTIONS: Record<StopKind, EnvelopeAction[]> = {
  blank: ["open", "again"],
  unfinished: ["open", "again"],
  changed: ["open", "take"],
  gone: ["anew"],
  file: ["anew"],
  purged: ["restart"],
  crowded: ["restart", "drafts"],
  cancelled: ["restart", "drafts"],
  taken: ["again", "drafts"],
  unknown: ["again"],
};

// The ways on from a company whose envelope was not made: each stop has at least one that can succeed.
export function envelopeActions(kind: StopKind): EnvelopeAction[] {
  return ACTIONS[kind];
}

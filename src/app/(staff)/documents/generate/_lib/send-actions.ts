import type { SendStopReason } from "@/server/generation/signing/send-stop";

/** unmade: a draft could not be made. unknown: anything else, a lost connection too. */
export type StopKind = SendStopReason | "unmade" | "unknown";
/** again: the same once more. open: the draft in its editor. anew: a new draft in the place of a lost one. esign: the envelope is made ready in e-signing, to finish there. emails: who signs, with their
 * boxes. drafts: Generated documents. restart: Generate documents. leave: go on without this company. */
export type SendAction = "again" | "open" | "anew" | "esign" | "emails" | "drafts" | "restart" | "leave";

const ACTIONS: Record<StopKind, SendAction[]> = {
  blank: ["open", "again"],
  unfinished: ["open", "again"],
  gone: ["anew"],
  file: ["anew"],
  purged: ["restart"],
  places: ["esign", "open", "again"],
  word: ["esign"],
  emails: ["emails", "again"],
  discarded: ["drafts"],
  // The people a batch was started with stay: when they changed in the record, only starting again helps.
  unmade: ["again", "restart"],
  unknown: ["again"],
};

// The ways on from a company that did not go out: each stop has at least one that can succeed, beside leaving the company out.
export function sendActions(kind: StopKind): SendAction[] {
  return [...ACTIONS[kind], "leave"];
}

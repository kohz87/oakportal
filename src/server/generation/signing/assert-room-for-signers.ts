import type { Ctx } from "@/lib/ctx/types";
import { getEsigningCcEmails } from "@/lib/workspace/get-esigning-cc-emails";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { MAX_RECIPIENTS } from "@/server/esigning/schemas";
import { EnvelopeStop } from "./envelope-stop";

// Refuses more people than one envelope holds, before anything is finalised. Those who always get a copy count too: they are on a new envelope from the start; one that is there has its own.
export async function assertRoomForSigners(ctx: Ctx, signers: number, envelopeId: string | null): Promise<void> {
  const copies = envelopeId === null ? new Set((await getEsigningCcEmails(ctx.workspaceId)).map((email) => email.toLowerCase())).size : (await loadDraftCc(ctx, envelopeId)).length;
  if (signers + copies <= MAX_RECIPIENTS) return;
  const people = signers + " people would sign" + (copies === 0 ? "" : " and " + copies + " would get a copy");
  throw new EnvelopeStop("crowded", people + ", but one envelope holds " + MAX_RECIPIENTS + " people. Nothing was finalised. Start again with fewer people, or make the envelopes yourself from Generated documents.");
}

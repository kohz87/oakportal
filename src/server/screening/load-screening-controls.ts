import type { Ctx } from "@/lib/ctx/types";
import { mayRecordScreening } from "@/server/contacts/screening/may-record-screening";
import { listScreeningCandidates } from "./list-screening-candidates";
import { loadSentrowebSettings } from "./load-sentroweb-settings";
import type { ScreeningTarget } from "./screening-run-schemas";
import type { ScreeningCandidate } from "./subject-types";

export interface ScreeningControls {
  candidates: ScreeningCandidate[];
  /** The address of Sentroweb, or null when it is not set up. Never the sign-in. */
  address: string | null;
}

// What an Admin needs to run a check from this page and to look at a match, or null for everybody else.
export async function loadScreeningControls(ctx: Ctx, target: ScreeningTarget): Promise<ScreeningControls | null> {
  if (!(await mayRecordScreening(ctx))) return null;
  const [candidates, settings] = await Promise.all([listScreeningCandidates(ctx, target), loadSentrowebSettings(ctx)]);
  return { candidates, address: settings?.baseUrl ?? null };
}

import { setTimeout as pause } from "node:timers/promises";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import type { SentrowebErrorCode } from "@/lib/screening/sentroweb-error-codes";
import { resolveAllowedHost } from "@/server/connectors/assert-allowed-host";
import { loadSentrowebSettings } from "../load-sentroweb-settings";
import { openSentrowebSession } from "../sentroweb/open-sentroweb-session";
import { SentrowebError } from "../sentroweb/sentroweb-error";
import type { SentrowebSession } from "../sentroweb/types";
import { checkOneName, type WorkingRun } from "./check-one-name";
import { finishRun } from "./finish-run";
import { RunTakenError } from "./run-taken-error";

const RUN_AT_MOST_MS = 10 * 60_000;
const PAUSE_MS = 2_000;

// Works through one run: signs in once and searches its names one after another. The first name without a result ends it, so that a broken page or a lost sign-in never costs a credit for every name.
export async function workOnRun(ctx: Ctx, run: WorkingRun): Promise<SentrowebErrorCode | null> {
  const signal = AbortSignal.timeout(RUN_AT_MOST_MS);
  let session: SentrowebSession | null = null;
  let stopped: SentrowebErrorCode | null = null;
  try {
    const checks = await getScopedDb(ctx).screeningCheck.findMany({ where: { runId: run.id, status: "NOT_RUN", submittedAt: null }, orderBy: { position: "asc" } });
    const settings = await loadSentrowebSettings(ctx);
    if (!settings) throw new SentrowebError("NOT_CONFIGURED");
    const { hostname, port } = new URL(settings.baseUrl);
    await resolveAllowedHost(hostname, { kind: "http", port: Number(port) || 443 });
    session = await openSentrowebSession(settings, { signal, requiredCredits: checks.length });
    for (const [at, check] of checks.entries()) {
      if (at > 0) await pause(PAUSE_MS);
      stopped = await checkOneName(ctx, run, check, session, signal);
      if (stopped) break;
    }
  } catch (error) {
    if (error instanceof RunTakenError) throw error;
    if (!(error instanceof SentrowebError)) logger.warn("A Sentroweb check failed", { runId: run.id, error: errorMessage(error) });
    stopped = error instanceof SentrowebError ? error.code : "UNEXPECTED_ERROR";
  } finally {
    await session?.close();
  }
  await finishRun(ctx, run, stopped);
  return stopped;
}

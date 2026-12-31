import type { ScreeningCheck, ScreeningRun } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { SentrowebErrorCode } from "@/lib/screening/sentroweb-error-codes";
import { readSentrowebAnswer } from "../sentroweb/read-sentroweb-answer";
import { SentrowebError } from "../sentroweb/sentroweb-error";
import type { SentrowebAnswer, SentrowebSearch, SentrowebSession } from "../sentroweb/types";
import { holdRun, type HeldRun } from "./hold-run";
import { keepResult } from "./keep-result";

export type WorkingRun = ScreeningRun & HeldRun;

// Searches one name and saves what was found, or why there is no result. That the search is being sent is saved before it is, so that nothing sends it again whatever happens then. Gives the reason when there is none.
export async function checkOneName(ctx: Ctx, run: WorkingRun, check: ScreeningCheck, session: SentrowebSession, signal: AbortSignal): Promise<SentrowebErrorCode | null> {
  const write = (credits: number, data: { submittedAt?: Date | null; status?: "ERROR"; errorCode?: SentrowebErrorCode; checkedAt?: Date }) =>
    getScopedDb(ctx).$transaction(async (tx) => {
      await holdRun(tx, run, credits);
      await tx.screeningCheck.update({ where: { id: check.id }, data });
    });
  const search: SentrowebSearch = {
    name: check.name,
    searchType: check.isEntity ? "ENTITY" : "INDIVIDUAL",
    country: check.country,
    dateOfBirth: check.dateOfBirth,
    gender: check.gender === "MALE" || check.gender === "FEMALE" ? check.gender : null,
    fuzzy: run.fuzzy,
  };
  await write(0, { submittedAt: new Date() });
  let answer: SentrowebAnswer;
  try {
    answer = await session.search(search, { signal });
  } catch (error) {
    const known = error instanceof SentrowebError ? error : new SentrowebError("UNEXPECTED_ERROR", { searchSubmitted: true });
    // What it cost is counted as one credit when Sentroweb did not say.
    await write(known.searchSubmitted ? (known.credits ?? 1) : 0, { status: "ERROR", errorCode: known.code, checkedAt: new Date(), ...(known.searchSubmitted ? {} : { submittedAt: null }) });
    return known.code;
  }
  const reading = readSentrowebAnswer(search, answer);
  await keepResult(ctx, { run, check, reading, credits: answer.credits, pdf: answer.pdf });
  return reading.errorCode;
}

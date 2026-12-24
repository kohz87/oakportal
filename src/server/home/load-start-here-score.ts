import type { Ctx } from "@/lib/ctx/types";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { canHandToScore } from "@/server/score/can-hand-to-score";
import { describeDraft, type StartHereDraft } from "./describe-draft";
import { findOlderScoreJob } from "./find-older-score-job";
import type { HomeItem } from "./home-item";
import { readManualChoice } from "./read-manual-choice";
import type { ScoreLinkFact, ScoreWork } from "./score-work-types";
import { chooseStartHereState, type StartHereState } from "./start-here-state";
import { scoreTargetOf, type ScoreTarget } from "./score-target-of-item";

export type { StartHereDraft };

export interface StartHereScore {
  state: StartHereState;
  itemKey: string;
  target: ScoreTarget | null;
  draft: StartHereDraft | null;
  // The job behind "working", and what the card shows instead once Score says it has ended.
  job?: ScoreLinkFact;
  afterJob?: StartHereState;
}

// The Score state of the Start here card, from real data. Any failure gives the plain steps.
export async function loadStartHereScore(
  ctx: Ctx,
  item: HomeItem,
  connected: boolean,
  work: ScoreWork | undefined,
  now: Date,
): Promise<StartHereScore> {
  const target = scoreTargetOf(item);
  const plain: StartHereScore = { state: "manual", itemKey: item.id, target, draft: null };
  const isPerson = ctx.actor === "person" && ctx.userId !== null;
  if (!connected || !isPerson) return plain;
  try {
    const chosenManual = await readManualChoice(ctx, item.id);
    // Score is not offered a deadline whose next step is something other than filing it.
    const filable = (item.nextAction?.kind ?? "file") === "file";
    const canOffer = filable && !chosenManual && target !== null && (await canHandToScore(ctx, target.kind));
    const facts = {
      connected,
      isPerson,
      chosenManual,
      canOffer,
      hasDraft: work?.draft != null,
      hasOpenJob: work?.openJob === true,
    };
    const state = chooseStartHereState(facts);
    // A job of more than 24 hours ago can still wait for a person in Score, so the card asks about it before Score is offered again.
    const older = state === "offer" && target ? await findOlderScoreJob(ctx, target, now) : null;
    if (older) return { state: "working", itemKey: item.id, target, draft: null, job: older, afterJob: "offer" };
    const draft = state === "draft" && work?.draft ? await describeDraft(ctx, work.draft) : null;
    const working = state === "working" && work?.job ? { job: work.job, afterJob: chooseStartHereState({ ...facts, hasOpenJob: false }) } : {};
    return { state, itemKey: item.id, target, draft, ...working };
  } catch (err) {
    logger.error("home start here score read failed", { message: errorMessage(err) });
    return plain;
  }
}

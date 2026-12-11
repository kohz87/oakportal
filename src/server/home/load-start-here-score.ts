import type { Ctx } from "@/lib/ctx/types";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { canHandToScore } from "@/server/score/can-hand-to-score";
import { describeDraft, type StartHereDraft } from "./describe-draft";
import type { HomeItem } from "./home-item";
import { readManualChoice } from "./read-manual-choice";
import type { ScoreWork } from "./score-work-types";
import { chooseStartHereState, type StartHereState } from "./start-here-state";
import { scoreTargetOf, type ScoreTarget } from "./score-target-of-item";

export type { StartHereDraft };

export interface StartHereScore {
  state: StartHereState;
  itemKey: string;
  target: ScoreTarget | null;
  draft: StartHereDraft | null;
}

// The Score state of the Start here card, from real data. Any failure gives the plain steps.
export async function loadStartHereScore(
  ctx: Ctx,
  item: HomeItem,
  connected: boolean,
  work: ScoreWork | undefined,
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
    const state = chooseStartHereState({
      connected,
      isPerson,
      chosenManual,
      canOffer,
      hasDraft: work?.draft != null,
      hasOpenJob: work?.openJob === true,
    });
    const draft = state === "draft" && work?.draft ? await describeDraft(ctx, work.draft) : null;
    return { state, itemKey: item.id, target, draft };
  } catch (err) {
    logger.error("home start here score read failed", { message: errorMessage(err) });
    return plain;
  }
}

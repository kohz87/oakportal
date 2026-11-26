import type { HomeItem } from "@/server/home/home-item";
import type { StartHereScore } from "@/server/home/load-start-here-score";
import { ScoreDraftBox } from "./ScoreDraftBox";
import { ScoreOfferBox } from "./ScoreOfferBox";
import { ScorePlainBox } from "./ScorePlainBox";
import { ScoreWorkingBox } from "./ScoreWorkingBox";

export interface StartHereScoreBoxProps {
  item: HomeItem;
  score: StartHereScore;
  connected: boolean;
}

// The box on the right of the Start here card: offer, working, draft or the plain steps.
export function StartHereScoreBox({ item, score, connected }: StartHereScoreBoxProps) {
  if (score.state === "offer" && score.target) return <ScoreOfferBox target={score.target} itemKey={score.itemKey} />;
  if (score.state === "working") return <ScoreWorkingBox target={score.target} itemKey={score.itemKey} />;
  if (score.state === "draft" && score.draft) return <ScoreDraftBox draft={score.draft} itemKey={score.itemKey} />;
  return <ScorePlainBox href={item.href} connected={connected} />;
}

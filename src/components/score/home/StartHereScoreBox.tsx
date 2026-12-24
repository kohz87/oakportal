import { Suspense } from "react";
import type { HomeItem } from "@/server/home/home-item";
import type { StartHereScore } from "@/server/home/load-start-here-score";
import { ScoreDraftBox } from "./ScoreDraftBox";
import { ScoreOfferBox } from "./ScoreOfferBox";
import { ScorePlainBox } from "./ScorePlainBox";
import { ScoreWorkingBox } from "./ScoreWorkingBox";
import { ScoreWorkingBoxJob } from "./ScoreWorkingBoxJob";

export interface StartHereScoreBoxProps {
  item: HomeItem;
  score: StartHereScore;
}

// The box on the right of the Start here card: offer, working, draft or the plain steps.
export function StartHereScoreBox({ item, score }: StartHereScoreBoxProps) {
  if (score.state === "offer" && score.target) return <ScoreOfferBox target={score.target} itemKey={score.itemKey} />;
  if (score.state === "working" && score.job) {
    return (
      <Suspense key={score.job.id} fallback={<ScoreWorkingBox target={score.target} itemKey={score.itemKey} state={null} sentAt={score.job.createdAt} />}>
        <ScoreWorkingBoxJob item={item} score={score} job={score.job} />
      </Suspense>
    );
  }
  if (score.state === "draft" && score.draft) return <ScoreDraftBox draft={score.draft} itemKey={score.itemKey} />;
  return <ScorePlainBox item={item} />;
}

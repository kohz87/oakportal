import type { ScoreWorkState } from "@/lib/score/score-work-state";
import { scoreWorkText } from "@/lib/score/score-work-text";
import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreTarget } from "@/server/home/score-target-of-item";
import { HomeManualButton } from "./HomeManualButton";

export interface ScoreWorkingBoxProps {
  target: ScoreTarget | null;
  itemKey: string;
  // How the job stands in Score; null while asking, or when Score did not say.
  state: ScoreWorkState | null;
  sentAt: Date;
}

// A Score job for this item is open and nothing has come back yet. It says "preparing" only when Score says it is working.
export function ScoreWorkingBox({ target, itemKey, state, sentAt }: ScoreWorkingBoxProps) {
  const working = state === "working";
  return (
    <div className="sbox">
      <div className="sbox-h">
        <span className="smk home-sbox-mark">S</span>
        <div>
          <b>{working ? "Score is preparing …" : "Handed to Score"}</b>
          <span>{scoreWorkText(state, sentAt)}</span>
        </div>
      </div>
      <div className="chk">
        {working ? <span className="spin" /> : null}
        {target ? SCORE_TRIGGER_LABELS[target.kind] : "This item"}
      </div>
      <div className="acts">
        <HomeManualButton itemKey={itemKey} label="Do it myself instead" />
      </div>
    </div>
  );
}

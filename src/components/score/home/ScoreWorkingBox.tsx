import { SCORE_TRIGGER_LABELS } from "@/lib/score/trigger-kinds";
import type { ScoreTarget } from "@/server/home/score-target-of-item";
import { HomeManualButton } from "./HomeManualButton";

export interface ScoreWorkingBoxProps {
  target: ScoreTarget | null;
  itemKey: string;
}

// A Score job for this item is open and nothing has come back yet.
export function ScoreWorkingBox({ target, itemKey }: ScoreWorkingBoxProps) {
  return (
    <div className="sbox">
      <div className="sbox-h">
        <span className="smk home-sbox-mark">S</span>
        <div>
          <b>Score is preparing …</b>
          <span>Usually under a minute</span>
        </div>
      </div>
      <div className="chk">
        <span className="spin" />
        {target ? SCORE_TRIGGER_LABELS[target.kind] : "This item"}
      </div>
      <div className="acts">
        <HomeManualButton itemKey={itemKey} label="Do it myself instead" />
      </div>
    </div>
  );
}

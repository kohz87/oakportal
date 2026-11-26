import { HomeHandButton } from "./HomeHandButton";
import { HomeManualButton } from "./HomeManualButton";
import type { ScoreTarget } from "@/server/home/score-target-of-item";

export interface ScoreOfferBoxProps {
  target: ScoreTarget;
  itemKey: string;
}

// Score is connected and the trigger is on: offer to prepare the next step, or let the person do it.
export function ScoreOfferBox({ target, itemKey }: ScoreOfferBoxProps) {
  return (
    <div className="sbox">
      <div className="sbox-h">
        <span className="smk home-sbox-mark">S</span>
        <div>
          <b>Score can prepare the next step</b>
          <span>You approve it before anything is sent.</span>
        </div>
      </div>
      <div className="acts home-sbox-acts">
        <HomeHandButton kind={target.kind} resource={target.resource} resourceId={target.resourceId} />
        <HomeManualButton itemKey={itemKey} />
      </div>
    </div>
  );
}

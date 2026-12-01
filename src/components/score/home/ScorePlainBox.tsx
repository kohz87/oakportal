import { ButtonLink } from "@/components/ui";
import type { HomeItem } from "@/server/home/home-item";
import { plainBoxHint } from "./plain-box-hint";
import { plainBoxLabel } from "./plain-box-label";

export interface ScorePlainBoxProps {
  item: HomeItem;
}

// The plain card, as before Score: the next step and a link to do the work. Where Score is not connected, the strip under the card says so once.
export function ScorePlainBox({ item }: ScorePlainBoxProps) {
  return (
    <div className="sbox plain">
      <div className="sbox-h">
        <div>
          <b>Next step</b>
          <span>{plainBoxHint(item)}</span>
        </div>
      </div>
      <div className="acts">
        <ButtonLink href={item.href} variant="red" size="sm">
          {plainBoxLabel(item)}
        </ButtonLink>
      </div>
    </div>
  );
}

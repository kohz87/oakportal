import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import type { HomeItem } from "@/server/home/home-item";
import { plainBoxHint } from "./plain-box-hint";
import { plainBoxLabel } from "./plain-box-label";

export interface ScorePlainBoxProps {
  item: HomeItem;
  connected: boolean;
}

// The plain card, as before Score: the next step and a link to do the work. Score not being connected adds the way to connect it.
export function ScorePlainBox({ item, connected }: ScorePlainBoxProps) {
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
      {connected ? null : (
        <div className="home-sbox-off">
          <span className="smk off home-sbox-mark-sm">S</span>
          <span>
            Score is not connected. <Link href="/setup/mcp">Connect in Setup</Link>
          </span>
        </div>
      )}
    </div>
  );
}

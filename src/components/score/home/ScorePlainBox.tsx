import Link from "next/link";
import { ButtonLink } from "@/components/ui";

export interface ScorePlainBoxProps {
  href: string;
  connected: boolean;
}

// The plain card, as before Score: a link to do the work. Score not being connected adds the way to connect it.
export function ScorePlainBox({ href, connected }: ScorePlainBoxProps) {
  return (
    <div className="sbox plain">
      <div className="acts">
        <ButtonLink href={href} variant="primary">
          Open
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

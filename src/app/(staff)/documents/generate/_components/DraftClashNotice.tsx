import { Button, ButtonLink } from "@/components/ui";
import type { DraftClash } from "../_lib/draft-clash-result";

export interface DraftClashNoticeProps {
  clash: DraftClash;
  busy: boolean;
  /** Drops what was changed here and opens the draft as the other window left it. */
  onNewer: () => void;
  /** Goes on with what is on this page, in a draft of its own. */
  onMine: () => void;
}

// Two windows had one draft, and this one is behind: what happened, and the ways on. Nothing is saved or made before one is chosen.
export function DraftClashNotice({ clash: { kind, madeHref }, busy, onNewer, onMine }: DraftClashNoticeProps) {
  const what = kind === "changed" ? "This draft was changed in another window." : madeHref ? "The documents of this draft were made in another window." : "This draft was discarded, or its documents were made, in another window.";
  const next = kind === "changed" ? "What you changed here since is not saved. Load the newer one, which drops it, or keep yours as a draft of its own." : "What you see here is not saved. Keep it as a draft of its own to go on with it.";
  return (
    <div className="li boxed billing-banner" role="alert">
      <span className="a">
        <b>{what}</b>
        <span>{next}</span>
      </span>
      <span className="acts">
        {kind === "changed" ? (
          <Button size="sm" disabled={busy} onClick={onNewer}>
            Load the newer one
          </Button>
        ) : (
          <ButtonLink size="sm" href={madeHref ?? "/documents/generated"}>
            {madeHref ? "Open the documents" : "Go to the list"}
          </ButtonLink>
        )}
        <Button size="sm" disabled={busy} onClick={onMine}>
          Keep mine as a new draft
        </Button>
      </span>
    </div>
  );
}

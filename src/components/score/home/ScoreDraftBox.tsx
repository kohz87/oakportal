import { ButtonLink } from "@/components/ui";
import type { StartHereDraft } from "@/server/home/load-start-here-score";
import { HomeApproveButton } from "./HomeApproveButton";
import { HomeManualButton } from "./HomeManualButton";

export interface ScoreDraftBoxProps {
  draft: StartHereDraft;
  itemKey: string;
}

// Score's draft is waiting: its summary, then approve it, edit it in the intake review, or do it yourself.
export function ScoreDraftBox({ draft, itemKey }: ScoreDraftBoxProps) {
  return (
    <div className="sbox">
      <div className="sbox-h">
        <span className="smk home-sbox-mark">S</span>
        <div>
          <b>{draft.title}</b>
          <span>Drafted by {draft.sourceName}. Nothing is sent until you approve it.</span>
        </div>
      </div>
      {draft.lines.length > 0 ? (
        <div className="bubble home-draft-lines">
          {draft.lines.map((line) => (
            <p key={line.label}>
              <b>{line.label}</b> {line.value}
            </p>
          ))}
        </div>
      ) : null}
      <div className="acts home-sbox-acts">
        {draft.canApprove ? <HomeApproveButton proposalId={draft.proposalId} /> : null}
        <ButtonLink href={"/documents/intake?item=" + draft.proposalId} size="sm">
          Edit
        </ButtonLink>
        <span className="home-sbox-push">
          <HomeManualButton itemKey={itemKey} />
        </span>
      </div>
    </div>
  );
}

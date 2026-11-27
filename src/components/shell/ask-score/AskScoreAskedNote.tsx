import { ButtonLink } from "@/components/ui";

export interface AskScoreAskedNoteProps {
  scoreUrl: string | null;
}

// Score's side of the conversation after a question is sent. The answer appears in Score; anything Score drafts
// comes back here as a proposal that waits for approval.
export function AskScoreAskedNote({ scoreUrl }: AskScoreAskedNoteProps) {
  return (
    <div className="cm s">
      <span className="smk sm">S</span>
      <div className="sa">
        <p>Asked. The answer will appear in Score. Anything it drafts comes back here for you to approve.</p>
        {scoreUrl ? (
          <ButtonLink href={scoreUrl} variant="ghost" size="sm">
            Open Score
          </ButtonLink>
        ) : null}
      </div>
    </div>
  );
}

import { ButtonLink } from "@/components/ui";

export interface AskScoreAskedNoteProps {
  scoreUrl: string | null;
}

// Shown after a question is sent. The answer appears in Score; anything Score drafts waits for approval here.
export function AskScoreAskedNote({ scoreUrl }: AskScoreAskedNoteProps) {
  return (
    <div className="s-intro">
      <b>Asked Score</b>
      <span>Answer will appear in Score. Drafts come back as proposals for you to approve.</span>
      {scoreUrl ? (
        <ButtonLink href={scoreUrl} variant="ghost" size="sm">
          Open Score
        </ButtonLink>
      ) : null}
    </div>
  );
}

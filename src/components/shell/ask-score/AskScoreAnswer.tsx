import { ScoreMarkdown } from "./ScoreMarkdown";
import { formatDateTime } from "@/lib/time/format-date-time";

export interface AskScoreAnswerProps {
  answer: string;
  answeredAt: Date | null;
}

// Score's answer under a question, drawn as Markdown (tables, lists, bold, code, safe links) the way it reads in Score.
export function AskScoreAnswer({ answer, answeredAt }: AskScoreAnswerProps) {
  return (
    <div className="cm s">
      <span className="smk sm">S</span>
      <div className="sa">
        <ScoreMarkdown text={answer} />
        <span className="s">Answered by Score{answeredAt ? " · " + formatDateTime(new Date(answeredAt)) : ""}</span>
      </div>
    </div>
  );
}

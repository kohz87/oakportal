import { formatDateTime } from "@/lib/time/format-date-time";

export interface AskScoreAnswerProps {
  answer: string;
  answeredAt: Date | null;
}

// Score's answer under a question. Plain text only: React escapes it, and the stylesheet keeps its line breaks.
export function AskScoreAnswer({ answer, answeredAt }: AskScoreAnswerProps) {
  return (
    <div className="cm s">
      <span className="smk sm">S</span>
      <div className="sa">
        <p className="ask-answer">{answer}</p>
        <span className="s">Answered by Score{answeredAt ? " · " + formatDateTime(new Date(answeredAt)) : ""}</span>
      </div>
    </div>
  );
}

"use client";

import { useActionState } from "react";
import { Button, TextArea } from "@/components/ui";
import { askScoreAction } from "@/app/(staff)/_score/actions/ask-score-action";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { AskScoreAskedNote } from "./AskScoreAskedNote";

export interface AskScoreQuestionFormProps {
  path: string;
  title: string;
  companyId?: string;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl: string | null;
}

const INITIAL: ScoreActionState = {};

// Sends a question from the Ask Score window through the action. The note after each send says where the answer
// goes; the form stays so the next question can be asked. React resets the textarea after a successful send.
export function AskScoreQuestionForm({ path, title, companyId, scoreBaseUrl }: AskScoreQuestionFormProps) {
  const [state, formAction, pending] = useActionState(askScoreAction, INITIAL);
  return (
    <div className="ask-form">
      {state.ok ? <AskScoreAskedNote scoreUrl={scoreBaseUrl} /> : null}
      <form action={formAction}>
        <input type="hidden" name="path" value={path} />
        <input type="hidden" name="title" value={title} />
        <input type="hidden" name="companyId" value={companyId ?? ""} />
        <TextArea name="question" rows={2} required maxLength={2000} aria-label="Question for Score" />
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Asking…" : "Ask"}
        </Button>
        {state.error ? <span className="s" role="alert">{state.error}</span> : null}
      </form>
    </div>
  );
}

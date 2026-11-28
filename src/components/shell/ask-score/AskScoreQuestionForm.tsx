"use client";

import { useActionState, type KeyboardEvent, type RefObject } from "react";
import { Button, TextArea } from "@/components/ui";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { askScoreAction } from "@/app/(staff)/_score/actions/ask-score-action";
import type { ScoreActionState } from "@/lib/score/score-action-state";

export interface AskScoreQuestionFormProps {
  path: string;
  title: string;
  companyId?: string;
  placeholder: string;
  formRef: RefObject<HTMLFormElement | null>;
  textRef: RefObject<HTMLTextAreaElement | null>;
  /** Called with the question once Score has taken it. */
  onAsked: (question: string) => void;
}

const INITIAL: ScoreActionState = {};

// Sends a question from the Ask Score window through the action. Enter sends, Shift Enter starts a new line. React
// resets the textarea after a successful send, so the next question can be asked.
export function AskScoreQuestionForm({ path, title, companyId, placeholder, formRef, textRef, onAsked }: AskScoreQuestionFormProps) {
  const [state, formAction, pending] = useActionState(async (previous: ScoreActionState, data: FormData) => {
    const result = await askScoreAction(previous, data);
    if (result.ok) onAsked(String(data.get("question") ?? ""));
    return result;
  }, INITIAL);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!pending) formRef.current?.requestSubmit();
  }

  return (
    <div className="ask-form">
      <form action={formAction} ref={formRef} data-pending={pending ? "true" : undefined}>
        <input type="hidden" name="path" value={path} />
        <input type="hidden" name="title" value={title} />
        <input type="hidden" name="companyId" value={companyId ?? ""} />
        <TextArea
          ref={textRef}
          name="question"
          rows={2}
          required
          maxLength={2000}
          placeholder={placeholder}
          aria-label="Question for Score"
          onKeyDown={onKeyDown}
        />
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Asking…" : "Ask"}
        </Button>
        {formSummaryText(state, []) ? (
          <span className="s" role="alert">
            {formSummaryText(state, [])}
          </span>
        ) : null}
      </form>
    </div>
  );
}

"use client";

import { useActionState, useEffect, useRef, type KeyboardEvent, type RefObject } from "react";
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
  /** Holds the id of a question that is being sent again (Retry); empty for a new question. */
  retryRef: RefObject<HTMLInputElement | null>;
  /** Called once the question is saved; the call to Score runs after that, and the window shows how it went. */
  onAsked: () => void;
}

const INITIAL: ScoreActionState = {};

// Sends a question from the Ask Score window through the action. Enter sends, Shift Enter starts a new line. React
// resets the textarea after a successful send, so the next question can be asked.
export function AskScoreQuestionForm({ path, title, companyId, placeholder, formRef, textRef, retryRef, onAsked }: AskScoreQuestionFormProps) {
  // The text of the last send, so a send that is refused (nothing was saved) gives it back: React empties the box after every send.
  const lastQuestion = useRef("");
  const [state, formAction, pending] = useActionState(async (previous: ScoreActionState, data: FormData) => {
    lastQuestion.current = String(data.get("question") ?? "");
    const result = await askScoreAction(previous, data).catch((): ScoreActionState => ({ ok: false, error: "Couldn't reach Oakportal. Check your connection and try again." }));
    if (retryRef.current) retryRef.current.value = "";
    if (result.ok) onAsked();
    return result;
  }, INITIAL);

  useEffect(() => {
    if (state.ok === false && textRef.current && textRef.current.value === "") textRef.current.value = lastQuestion.current;
  }, [state, textRef]);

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
        <input type="hidden" name="retryId" defaultValue="" ref={retryRef} />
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

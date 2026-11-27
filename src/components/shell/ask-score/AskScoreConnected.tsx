"use client";

import { useRef, useState } from "react";
import { AskScoreMessages } from "./AskScoreMessages";
import { AskScoreQuestionForm } from "./AskScoreQuestionForm";
import { AskScoreSuggestions } from "./AskScoreSuggestions";
import { askScoreSuggestions } from "./ask-score-suggestions";

export interface AskScoreConnectedProps {
  path: string;
  title: string;
  companyId?: string;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl: string | null;
}

// The connected Ask Score window: the intro until the first question, the questions asked here with Score's note,
// the question chips, and the question box. The answers themselves appear in Score.
export function AskScoreConnected({ path, title, companyId, scoreBaseUrl }: AskScoreConnectedProps) {
  const [asked, setAsked] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  function pick(question: string) {
    // A send still in flight (the form marks itself) ignores another chip tap, so one tap asks one question.
    if (!textRef.current || formRef.current?.dataset.pending === "true") return;
    textRef.current.value = question;
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <div className="sp-body">
        {asked.length === 0 ? (
          <div className="s-intro">
            <b>Ask about anything in Oakportal</b>
            <span>Score reads the records you can see. Anything it drafts waits for your approval.</span>
          </div>
        ) : null}
        <AskScoreMessages asked={asked} scoreUrl={scoreBaseUrl} />
        <AskScoreSuggestions questions={askScoreSuggestions(path, companyId)} onPick={pick} />
      </div>
      <div className="sp-in">
        <AskScoreQuestionForm
          path={path}
          title={title}
          companyId={companyId}
          placeholder={"Ask Score about " + (companyId ? "this client" : "anything") + "…"}
          formRef={formRef}
          textRef={textRef}
          onAsked={(question) => setAsked((list) => [...list, question])}
        />
      </div>
    </>
  );
}

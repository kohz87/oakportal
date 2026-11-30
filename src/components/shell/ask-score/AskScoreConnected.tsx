"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { listAskScoreAction } from "@/app/(staff)/_score/actions/list-ask-score-action";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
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

// The connected Ask Score window: the intro until the first question, the person's questions with Score's answer under
// each (or Score's note until it answers), the question chips, and the question box. Questions load when the window
// opens, after each send, and on Refresh; there is no polling.
export function AskScoreConnected({ path, title, companyId, scoreBaseUrl }: AskScoreConnectedProps) {
  const [turns, setTurns] = useState<AskScoreTurn[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // Only the newest load may set the turns, so a slow older response cannot overwrite a newer one.
  const latest = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    setRefreshing(true);
    try {
      const loaded = await listAskScoreAction();
      if (mine !== latest.current) return;
      if (loaded) setTurns(loaded);
      setLoadFailed(loaded === null);
    } finally {
      if (mine === latest.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function pick(question: string) {
    // A send still in flight (the form marks itself) ignores another chip tap, so one tap asks one question.
    if (!textRef.current || formRef.current?.dataset.pending === "true") return;
    textRef.current.value = question;
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <div className="sp-body">
        {turns.length === 0 ? (
          <div className="s-intro">
            <b>Ask about anything in Oakportal</b>
            <span>
              Score answers with the access of the person who connected it, which can include records you can&apos;t open. Anything
              it drafts waits for your approval.
            </span>
          </div>
        ) : null}
        <div className="ask-refresh">
          {loadFailed ? (
            <span className="s" role="alert">
              Could not load your questions.
            </span>
          ) : null}
          <Button type="button" variant="ghost" size="sm" disabled={refreshing} onClick={() => void refresh()}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
        <AskScoreMessages turns={turns} scoreUrl={scoreBaseUrl} />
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
          onAsked={() => void refresh()}
        />
      </div>
    </>
  );
}

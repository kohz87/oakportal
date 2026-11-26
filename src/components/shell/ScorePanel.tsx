"use client";

import { useEffect, useRef } from "react";
import { ButtonLink } from "@/components/ui";
import { AskScoreQuestionForm } from "./ask-score/AskScoreQuestionForm";

export interface ScorePanelProps {
  label: string;
  connected: boolean;
  path: string;
  companyId?: string;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl: string | null;
  onMinimise: () => void;
  onClose: () => void;
}

/** The floating Ask Score window. A question goes to Score through the ASK_SCORE trigger; the answer appears in Score. */
export function ScorePanel({ label, connected, path, companyId, scoreBaseUrl, onMinimise, onClose }: ScorePanelProps) {
  const panelRef = useRef<HTMLElement>(null);

  // Put focus on the window itself so Escape works from the start.
  useEffect(() => {
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();
  }, []);

  // Not modal, so no focus trap. When the window goes away while focus was inside it, hand focus to the pill.
  useEffect(
    () => () => {
      window.setTimeout(() => {
        if (document.activeElement === document.body || document.activeElement === null) {
          document.querySelector<HTMLElement>(".sfab")?.focus();
        }
      }, 0);
    },
    [],
  );

  return (
    <aside className="spanel" aria-label="Ask Score" ref={panelRef} tabIndex={-1}>
      <div className="sp-head">
        <span className="smk">S</span>
        <div className="flex-fill">
          <b>Ask Score</b>
          <span>Looking at: {label}</span>
        </div>
        <ButtonLink href="/setup/mcp" variant="ghost" size="sm">
          Settings
        </ButtonLink>
        <button type="button" className="iconbtn" onClick={onMinimise} aria-label="Minimise Score" title="Minimise">
          –
        </button>
        <button
          type="button"
          className="iconbtn"
          onClick={onClose}
          aria-label="Close Score"
          title="Close"
        >
          ×
        </button>
      </div>
      <div className="sp-body">
        <div className="s-intro">
          <b>Ask about anything in Oakportal</b>
          <span>Score reads the records you can see. Anything it drafts waits for your approval.</span>
        </div>
        {connected ? null : (
          <div className="s-intro">
            <span className="smk off">S</span>
            <b>Score is not connected</b>
            <span>Oakportal works on its own. Connect Score to ask questions and have drafts prepared.</span>
            <ButtonLink href="/setup/mcp" variant="primary" size="sm">
              Connect Score
            </ButtonLink>
          </div>
        )}
      </div>
      {connected ? (
        <div className="sp-in">
          <AskScoreQuestionForm path={path} title={label} companyId={companyId} scoreBaseUrl={scoreBaseUrl} />
        </div>
      ) : null}
    </aside>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { AskScoreBudgetContext } from "./ask-score/AskScoreBudgetContext";
import { AskScoreClearConfirm } from "./ask-score/AskScoreClearConfirm";
import { AskScoreConnected } from "./ask-score/AskScoreConnected";
import { useAskScoreMaximised } from "./ask-score/use-ask-score-maximised";
import { useAskScoreTableBudget } from "./ask-score/use-ask-score-table-budget";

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

/** The floating Ask Score window. A question goes to Score through the ASK_SCORE trigger; the answer shows in the window. Not connected, the window is one block with a Connect Score button. */
export function ScorePanel({ label, connected, path, companyId, scoreBaseUrl, onMinimise, onClose }: ScorePanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [maximised, toggleMaximised] = useAskScoreMaximised();
  const tableBudget = useAskScoreTableBudget(panelRef, maximised);
  const [confirmingClear, setConfirmingClear] = useState(false);
  // Counts the clears, so the questions inside reload (and show none) when one finishes.
  const [clears, setClears] = useState(0);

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
    <aside className={maximised ? "spanel max" : "spanel"} aria-label="Ask Score" ref={panelRef} tabIndex={-1}>
      <div className="sp-head">
        <span className="smk">S</span>
        <div className="flex-fill">
          <b>Ask Score</b>
          <span>Looking at: {label}</span>
        </div>
        {connected ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingClear(true)} title="Hide your questions from this window">
            Clear
          </Button>
        ) : null}
        <ButtonLink href="/setup/mcp" variant="ghost" size="sm">
          Settings
        </ButtonLink>
        <button
          type="button"
          className="iconbtn sp-maxbtn"
          onClick={toggleMaximised}
          aria-label={maximised ? "Restore" : "Maximise"}
          title={maximised ? "Restore the window size" : "Make the window bigger"}
        >
          <Icon name={maximised ? "restore" : "maximise"} size={16} />
        </button>
        <button type="button" className="iconbtn" onClick={onMinimise} aria-label="Minimise Score" title="Minimise">
          –
        </button>
        <button
          type="button"
          className="iconbtn"
          onClick={onClose}
          aria-label="Close"
          title="Close the window"
        >
          ×
        </button>
      </div>
      {connected && confirmingClear ? (
        <AskScoreClearConfirm
          onCancel={() => setConfirmingClear(false)}
          onCleared={() => {
            setConfirmingClear(false);
            setClears((n) => n + 1);
          }}
        />
      ) : null}
      {connected ? (
        <AskScoreBudgetContext.Provider value={tableBudget}>
          <AskScoreConnected path={path} title={label} companyId={companyId} scoreBaseUrl={scoreBaseUrl} clears={clears} />
        </AskScoreBudgetContext.Provider>
      ) : (
        <div className="sp-body">
          <div className="s-intro">
            <span className="smk off lg">S</span>
            <b>Score is not connected</b>
            <span>Oakportal works on its own. Connect Score to ask questions and have drafts prepared.</span>
            <ButtonLink href="/setup/mcp" variant="primary" size="sm">
              Connect Score
            </ButtonLink>
          </div>
        </div>
      )}
    </aside>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { useOverlay } from "@/components/ui/useOverlay";
import { focusScoreOpener } from "./focus-score-opener";
import { AskScoreBudgetContext } from "./ask-score/AskScoreBudgetContext";
import { AskScoreClearConfirm } from "./ask-score/AskScoreClearConfirm";
import { AskScoreConnected } from "./ask-score/AskScoreConnected";
import { useAskScoreCovers } from "./ask-score/use-ask-score-covers";
import { useAskScoreMaximised } from "./ask-score/use-ask-score-maximised";
import { useAskScoreTableBudget } from "./ask-score/use-ask-score-table-budget";
import { useScoreClientName } from "./ask-score/use-score-client-name";

export interface ScorePanelProps {
  /** Minimised: the window stays mounted (the typed question is kept) but is not shown. */
  hidden?: boolean;
  label: string;
  connected: boolean;
  /** The person may open Setup, MCP and agents. Without it the Settings and Connect links are left out. */
  canSetUp?: boolean;
  /** The person may connect Score (mcp update). Without it the Connect Score button is left out. */
  canConnect?: boolean;
  path: string;
  companyId?: string;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl: string | null;
  /** The person has saved conversations: the "Earlier questions" link shows even when the window itself has none. */
  hasEarlierQuestions?: boolean;
  onMinimise: () => void;
  onClose: () => void;
}

// The most characters of a client name the "Looking at" line shows; the whole name is its hover text.
const CLIENT_NAME_MAX = 40;

/** The floating Ask Score window. A question goes to Score through the ASK_SCORE trigger; the answer shows in the window. Not connected, the window is one block with a Connect Score button. */
export function ScorePanel({ hidden = false, label, connected, canSetUp = false, canConnect = false, path, companyId, scoreBaseUrl, hasEarlierQuestions = true, onMinimise, onClose }: ScorePanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [maximised, toggleMaximised] = useAskScoreMaximised();
  const tableBudget = useAskScoreTableBudget(panelRef, maximised);
  // A window on top of the page is modal: Tab stays inside, the rest of the page is inert, Escape minimises it.
  const covers = useAskScoreCovers(maximised);
  const modal = !hidden && covers;
  useOverlay(modal, panelRef, onMinimise);
  const [confirmingClear, setConfirmingClear] = useState(false);
  // On a company page the line names the client: the first forty characters, the whole name on hover.
  const clientName = useScoreClientName(path, companyId);
  const clientShort = clientName.length > CLIENT_NAME_MAX ? clientName.slice(0, CLIENT_NAME_MAX).trimEnd() + "…" : clientName;
  const context = clientName ? label + " · " + clientShort : label;
  // Counts the clears, so the questions inside reload (and show none) when one finishes.
  const [clears, setClears] = useState(0);

  // Showing the window puts focus in the question box (or on the window itself when there is none, or on a touch screen where
  // focus would pull up the keyboard), so typing and Escape work at once. Hiding it hands focus to the round button.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (hidden) {
      // Hiding drops focus (a hidden element cannot keep it): give it to the round button, which is drawn in this same update.
      const at = document.activeElement;
      if (at === null || at === document.body || panel.contains(at)) focusScoreOpener();
      return;
    }
    const box = panel.querySelector<HTMLTextAreaElement>("textarea[name='question']");
    const fine = typeof window.matchMedia !== "function" || window.matchMedia("(pointer: fine)").matches;
    if (box && fine) box.focus({ preventScroll: true });
    else if (!panel.contains(document.activeElement)) panel.focus();
  }, [hidden]);

  // Not modal, so no focus trap. When the window goes away while focus was inside it, hand focus to the pill.
  useEffect(
    () => () => {
      window.setTimeout(() => {
        if (document.activeElement === document.body || document.activeElement === null) {
          focusScoreOpener();
        }
      }, 0);
    },
    [],
  );

  return (
    <aside className={maximised ? "spanel max" : "spanel"} aria-label="Ask Score" ref={panelRef} tabIndex={-1} hidden={hidden} data-keep-top-bar={maximised ? undefined : ""} role={modal ? "dialog" : undefined} aria-modal={modal ? true : undefined}>
      <div className="sp-head">
        <span className="smk">S</span>
        <div className="flex-fill">
          <b>Ask Score</b>
        </div>
        {connected ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmingClear(true)} title="Hide your questions from this window">
            Clear
          </Button>
        ) : null}
        {canSetUp ? (
          <ButtonLink href="/setup/mcp" variant="ghost" size="sm">
            Settings
          </ButtonLink>
        ) : null}
        <button
          type="button"
          className="iconbtn sp-maxbtn"
          onClick={toggleMaximised}
          aria-label={maximised ? "Restore" : "Maximise"}
          title={maximised ? "Restore the window size" : "Make the window bigger"}
        >
          <Icon name={maximised ? "restore" : "maximise"} size={16} />
        </button>
        <button type="button" className="iconbtn" onClick={onMinimise} aria-label="Minimise Score" title="Minimise: hide the window and keep your question">
          –
        </button>
        <button
          type="button"
          className="iconbtn"
          onClick={onClose}
          aria-label="Close"
          title="Close: hide the window and discard what you typed"
        >
          ×
        </button>
      </div>
      <p className="sp-ctx" title={"Looking at: " + (clientName ? label + " · " + clientName : label)}>
        Looking at: {context}
      </p>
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
          <AskScoreConnected path={path} title={label} companyId={companyId} scoreBaseUrl={scoreBaseUrl} clears={clears} hidden={hidden} hasEarlierQuestions={hasEarlierQuestions} />
        </AskScoreBudgetContext.Provider>
      ) : (
        <div className="sp-body">
          <div className="s-intro">
            <span className="smk off lg">S</span>
            <b>Score is not connected</b>
            <span>Oakportal works on its own. Connect Score to ask questions and have drafts prepared.</span>
            {canConnect ? (
              <ButtonLink href="/setup/mcp" variant="primary" size="sm">
                Connect Score
              </ButtonLink>
            ) : null}
          </div>
        </div>
      )}
    </aside>
  );
}

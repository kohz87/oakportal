"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Button, ButtonLink, TextArea } from "@/components/ui";
import type { ScoreMessage } from "./types";

export interface ScorePanelProps {
  label: string;
  connected: boolean;
  messages: readonly ScoreMessage[];
  onSend: (text: string) => void;
  onMinimise: () => void;
  onClose: () => void;
}

/** The floating Ask Score window. Minimise keeps the conversation; close clears it (see AskScore). */
export function ScorePanel({ label, connected, messages, onSend, onMinimise, onClose }: ScorePanelProps) {
  const [draft, setDraft] = useState("");
  const panelRef = useRef<HTMLElement>(null);

  // The input is disabled while Score is not connected, so put focus on the window itself (Escape needs it inside).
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

  function send() {
    const text = draft.trim();
    if (!connected || text === "") return;
    onSend(text);
    setDraft("");
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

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
          aria-label="Close and clear"
          title="Close and clear the conversation"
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
        {messages.map((message) =>
          message.who === "me" ? (
            <div key={message.id} className="cm me">
              {message.text}
            </div>
          ) : (
            <div key={message.id} className="cm s">
              <span className="smk">S</span>
              <div className="sa">
                <p>{message.text}</p>
              </div>
            </div>
          ),
        )}
      </div>
      <div className="sp-in">
        <TextArea
          rows={2}
          value={draft}
          disabled={!connected}
          autoFocus
          placeholder={"Ask Score about " + label + "…"}
          aria-label="Ask Score"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <Button variant="primary" size="sm" disabled={!connected || draft.trim() === ""} onClick={send}>
          Ask
        </Button>
      </div>
    </aside>
  );
}

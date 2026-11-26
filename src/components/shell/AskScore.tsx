"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pageForPath } from "@/lib/nav/routes";
import { ScoreFab } from "./ScoreFab";
import { ScorePanel } from "./ScorePanel";
import type { ScoreMessage } from "./types";

export interface AskScoreProps {
  connected: boolean;
}

// No AI calls in this phase: a question is recorded, and the reply says answering is not switched on yet.
const NOT_WIRED_REPLY = "Score is connected, but answering is not switched on in this build yet.";

/** Owns the Ask Score window state: Ctrl J toggles, Escape minimises, minimise keeps and close clears the chat. */
export function AskScore({ connected }: AskScoreProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ScoreMessage[]>([]);
  const nextId = useRef(0);
  const label = pageForPath(pathname)?.label ?? "this page";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        setOpen((v) => !v);
        return;
      }
      // Escape minimises only when focus is inside the Score window, so it does not fight the search palette.
      if (event.key === "Escape" && document.activeElement?.closest(".spanel")) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function send(text: string) {
    const mine = nextId.current;
    const reply = mine + 1;
    nextId.current = mine + 2;
    setMessages((prev) => [
      ...prev,
      { id: mine, who: "me", text },
      { id: reply, who: "score", text: NOT_WIRED_REPLY },
    ]);
  }

  if (!open) return <ScoreFab onOpen={() => setOpen(true)} />;

  return (
    <ScorePanel
      label={label}
      connected={connected}
      messages={messages}
      onSend={send}
      onMinimise={() => setOpen(false)}
      onClose={() => {
        setOpen(false);
        setMessages([]);
      }}
    />
  );
}

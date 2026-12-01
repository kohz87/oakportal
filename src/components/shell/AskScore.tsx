"use client";

import { usePathname } from "next/navigation";
import { useEffect, useReducer, useRef } from "react";
import { pageForPath } from "@/lib/nav/routes";
import { askScoreBlockedByDialog } from "./ask-score/ask-score-blocked-by-dialog";
import { askScoreCoversPage } from "./ask-score/ask-score-covers-page";
import { ASK_SCORE_WINDOW_START, askScoreWindowReducer } from "./ask-score/ask-score-window-state";
import { ScoreFab } from "./ScoreFab";
import { ScorePanel } from "./ScorePanel";
import { OPEN_SCORE_EVENT } from "./shell-keys";

export interface AskScoreProps {
  connected: boolean;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl?: string | null;
}

const COMPANY_PATH = /^\/companies\/([^/?#]+)/;
const NOT_A_COMPANY = new Set(["new", "import"]);

/**
 * Owns the Ask Score window state (see askScoreWindowReducer). Minimise (Ctrl J, Escape, the dash) hides the window but
 * keeps it, so the half-typed question and the conversation are still there when it comes back. Close (the cross) throws
 * the window away. The round button is always there while the window is hidden. A window that sits on top of the page
 * (maximised, or too narrow to dock) is minimised when the page changes. Ctrl J does nothing while a dialog is open.
 */
export function AskScore({ connected, scoreBaseUrl = null }: AskScoreProps) {
  const pathname = usePathname();
  const [{ mounted, open }, dispatch] = useReducer(askScoreWindowReducer, ASK_SCORE_WINDOW_START);
  const lastPath = useRef(pathname);
  const label = pageForPath(pathname)?.label ?? "this page";
  const openCompany = COMPANY_PATH.exec(pathname)?.[1];
  const companyId = openCompany && !NOT_A_COMPANY.has(openCompany) ? openCompany : undefined;

  useEffect(() => {
    const show = () => dispatch({ type: "open" });
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        if (!askScoreBlockedByDialog(document)) dispatch({ type: "toggle" });
        return;
      }
      // Escape minimises only when focus is inside the Score window, so it does not fight the search palette.
      if (event.key === "Escape" && document.activeElement?.closest(".spanel")) {
        dispatch({ type: "minimise" });
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SCORE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SCORE_EVENT, show);
    };
  }, []);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    dispatch({ type: "navigate", covers: askScoreCoversPage() });
  }, [pathname]);

  return (
    <>
      {mounted || open ? (
        <ScorePanel
          hidden={!open}
          label={label}
          connected={connected}
          path={pathname}
          companyId={companyId}
          scoreBaseUrl={scoreBaseUrl}
          onMinimise={() => dispatch({ type: "minimise" })}
          onClose={() => dispatch({ type: "close" })}
        />
      ) : null}
      {open ? null : <ScoreFab onOpen={() => dispatch({ type: "open" })} />}
    </>
  );
}

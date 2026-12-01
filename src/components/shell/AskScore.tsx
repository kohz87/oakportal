"use client";

import { usePathname } from "next/navigation";
import { useEffect, useReducer, useRef } from "react";
import { pageForPath } from "@/lib/nav/routes";
import { askScoreBlockedByDialog } from "./ask-score/ask-score-blocked-by-dialog";
import { askScoreAvailable } from "./ask-score/ask-score-available";
import { askScoreCoversPage } from "./ask-score/ask-score-covers-page";
import { ASK_SCORE_WINDOW_START, askScoreWindowReducer } from "./ask-score/ask-score-window-state";
import { ScoreFab } from "./ScoreFab";
import { ScorePanel } from "./ScorePanel";
import { OPEN_SCORE_EVENT } from "./shell-keys";

export interface AskScoreProps {
  connected: boolean;
  /** The person may open Setup, MCP and agents (mcp read), so they see its Settings link. */
  canSetUp?: boolean;
  /** The person may connect Score (mcp update). */
  canConnect?: boolean;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl?: string | null;
  /** The person has saved conversations, so the window links to them even when it shows none. */
  hasEarlierQuestions?: boolean;
}

const COMPANY_PATH = /^\/companies\/([^/?#]+)/;
const NOT_A_COMPANY = new Set(["new", "import", "bizfile"]);

/**
 * Owns the Ask Score window state (see askScoreWindowReducer). Minimise (Ctrl J, Escape, the dash) hides the window but
 * keeps it, so the half-typed question and the conversation are still there when it comes back. Close (the cross) throws
 * the window away. The round button is always there while the window is hidden. A window that sits on top of the page
 * (maximised, or too narrow to dock) is minimised when the page changes. Ctrl J does nothing while a dialog is open.
 * Where Score is not connected, the button says so and opens the way to connect it; a person who cannot connect Score gets no button
 * and no Ctrl J, because there is nothing for them to do there.
 */
export function AskScore({ connected, canSetUp = false, canConnect = false, scoreBaseUrl = null, hasEarlierQuestions = true }: AskScoreProps) {
  const pathname = usePathname();
  const [{ mounted, open }, dispatch] = useReducer(askScoreWindowReducer, ASK_SCORE_WINDOW_START);
  const lastPath = useRef(pathname);
  const available = askScoreAvailable(connected, canConnect);
  const label = pageForPath(pathname)?.label ?? "this page";
  const openCompany = COMPANY_PATH.exec(pathname)?.[1];
  const companyId = openCompany && !NOT_A_COMPANY.has(openCompany) ? openCompany : undefined;

  useEffect(() => {
    if (!available) return;
    const show = () => dispatch({ type: "open" });
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        if (!askScoreBlockedByDialog(document)) dispatch({ type: "toggle" });
        return;
      }
      // Escape minimises only when focus is inside the Score window, so it does not fight the search palette.
      // A dialog or menu opened over it takes the Escape first.
      if (event.key === "Escape" && !event.defaultPrevented && !askScoreBlockedByDialog(document) && document.activeElement?.closest(".spanel")) {
        dispatch({ type: "minimise" });
      }
    };
    // Capture phase: this runs before a dialog's own Escape handler closes it, so "a dialog is open" is still true here.
    window.addEventListener("keydown", onKey, true);
    window.addEventListener(OPEN_SCORE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener(OPEN_SCORE_EVENT, show);
    };
  }, [available]);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    dispatch({ type: "navigate", covers: askScoreCoversPage() });
  }, [pathname]);

  if (!available) return null;
  return (
    <>
      {mounted || open ? (
        <ScorePanel
          hidden={!open}
          label={label}
          connected={connected}
          canSetUp={canSetUp}
          canConnect={canConnect}
          path={pathname}
          companyId={companyId}
          scoreBaseUrl={scoreBaseUrl}
          hasEarlierQuestions={hasEarlierQuestions}
          onMinimise={() => dispatch({ type: "minimise" })}
          onClose={() => dispatch({ type: "close" })}
        />
      ) : null}
      {open ? null : <ScoreFab connected={connected} onOpen={() => dispatch({ type: "open" })} />}
    </>
  );
}

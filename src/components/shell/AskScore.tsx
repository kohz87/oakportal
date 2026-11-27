"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { pageForPath } from "@/lib/nav/routes";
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

/** Owns the Ask Score window state: Ctrl J toggles, Escape or minimise hides it. Questions go to Score, not into a local chat. */
export function AskScore({ connected, scoreBaseUrl = null }: AskScoreProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const label = pageForPath(pathname)?.label ?? "this page";
  const openCompany = COMPANY_PATH.exec(pathname)?.[1];
  const companyId = openCompany && !NOT_A_COMPANY.has(openCompany) ? openCompany : undefined;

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
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SCORE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SCORE_EVENT, onOpen);
    };
  }, []);

  if (!open) return <ScoreFab onOpen={() => setOpen(true)} />;

  return (
    <ScorePanel
      label={label}
      connected={connected}
      path={pathname}
      companyId={companyId}
      scoreBaseUrl={scoreBaseUrl}
      onMinimise={() => setOpen(false)}
      onClose={() => setOpen(false)}
    />
  );
}

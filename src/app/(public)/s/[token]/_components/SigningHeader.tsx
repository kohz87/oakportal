"use client";

import type { ReactNode } from "react";
import { Button, ProgressBar } from "@/components/ui";

// The sticky header of the signing page: what is being signed and from whom, progress, the one primary action and the menu.
export function SigningHeader({
  title,
  from,
  progress,
  noun = "done",
  action,
  busy,
  onAction,
  menu,
  notice,
  status,
}: {
  title: string;
  from: string;
  progress: { done: number; total: number };
  /** "signed" when the signer only signs, so the count matches the picker and the guide. */
  noun?: "signed" | "done";
  action: { kind: string; label: string };
  busy: boolean;
  onAction(): void;
  menu?: ReactNode;
  /** The quiet "Saved" line. */
  status?: ReactNode;
  /** A connection or form problem, shown inside the header so it is seen wherever the page is scrolled to. */
  notice?: string;
}) {
  const percent = progress.total > 0 ? (progress.done / progress.total) * 100 : 0;
  return (
    <header className="card sgn-head">
      <div className="sgn-head-title">
        <h1 title={title}>{title}</h1>
        <div className="sgn-head-sub">
          {from ? <span className="foot-note sgn-from">{from}</span> : null}
          {status}
        </div>
      </div>
      {progress.total > 0 ? (
        <div className="sgn-progress">
          <span className="foot-note">{`${progress.done} of ${progress.total} ${noun}`}</span>
          <ProgressBar label="Signing progress" value={percent} />
        </div>
      ) : null}
      <Button id="sgn-primary" variant="primary" disabled={busy} onClick={onAction}>
        {busy ? "Finishing…" : action.label}
      </Button>
      {menu}
      {notice ? (
        <p className="sgn-head-notice" role="alert">
          {notice}
        </p>
      ) : null}
    </header>
  );
}

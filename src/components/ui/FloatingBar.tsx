import type { ReactNode } from "react";
import { cx } from "./cx";
import { FootBarHeight } from "./FootBarHeight";

export interface FloatingBarProps {
  /** The name of the nav landmark, e.g. "Wizard steps". */
  label: string;
  /** A row of its own above the rest, on as many lines as it takes: what stands in the way. */
  notice?: ReactNode;
  noticeId?: string;
  /** Left: the Back button. */
  start?: ReactNode;
  /** A short line beside Back, e.g. why Next is off. */
  hint?: string | null;
  hintId?: string;
  /** A quiet note before the buttons, e.g. "Draft saved 14:05". */
  status?: ReactNode;
  /** The buttons, primary last. */
  end: ReactNode;
  className?: string;
}

// The action bar that stays at the foot of a multi-step screen: one row, two on a phone. Back and its hint sit left; the note and the buttons sit right. Its height is kept free (FootBarHeight).
export function FloatingBar({ label, notice, noticeId, start, hint, hintId, status, end, className }: FloatingBarProps) {
  return (
    <nav className={cx("floatbar", className)} aria-label={label}>
      <FootBarHeight />
      {notice ? (
        <div id={noticeId} className="floatbar-notice">
          {notice}
        </div>
      ) : null}
      <div className="floatbar-start">
        {start}
        {hint ? (
          <span id={hintId} className="floatbar-hint" title={hint}>
            {hint}
          </span>
        ) : null}
      </div>
      {status ? <div className="floatbar-status">{status}</div> : null}
      <div className="floatbar-end">{end}</div>
    </nav>
  );
}

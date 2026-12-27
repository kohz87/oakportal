import { cx } from "@/components/ui/cx";
import type { DocumentState } from "../_lib/document-state";
import { StateMark } from "./StateMark";

export interface OverviewCellProps {
  document: string;
  company: string;
  /** The name of the document stands in it, because no column says it. */
  isNamed: boolean;
  state: DocumentState;
  isShown: boolean;
  /** Tab stops here: at every one, or in a big batch at one of them, from which the arrow keys go on. */
  isStop: boolean;
  onFocus: () => void;
  onGo: () => void;
}

// One document in the overview: how it stands, and the way there.
export function OverviewCell({ document, company, isNamed, state, isShown, isStop, onFocus, onGo }: OverviewCellProps) {
  return (
    <button type="button" className={cx("ov-cell", isShown && "on")} aria-label={document + " for " + company + ": " + state.word} aria-current={isShown ? "true" : undefined} tabIndex={isStop ? undefined : -1} onFocus={onFocus} onClick={onGo}>
      {isNamed ? <span className="ov-name">{document}</span> : null}
      <StateMark state={state} />
    </button>
  );
}

"use client";

import { Button, SegmentedControl } from "@/components/ui";
import type { ComposeMode, ComposePiece } from "@/lib/templates/compose/compose-types";

export interface PickedRowProps {
  piece: ComposePiece;
  sourceName: string;
  mode: ComposeMode;
  /** Whether the person may make a standard clause and change the source template. */
  canShare: boolean;
  first: boolean;
  last: boolean;
  onMode: (mode: ComposeMode) => void;
  onMove: (by: -1 | 1) => void;
}

const MODES = [
  { value: "own", label: "Own copy" },
  { value: "linked", label: "Standard clause" },
];

// One picked section of the new template: where it is from, own copy or standard clause, and its place. Without a choice it says why not.
export function PickedRow({ piece, sourceName, mode, canShare, first, last, onMode, onMove }: PickedRowProps) {
  const choice = piece.clause !== null || (canShare && piece.shareProblem === null);
  return (
    <div className="li tpl-picked">
      <div className="a">
        <b>{piece.title}</b>
        <span>From {sourceName}</span>
        {choice ? <SegmentedControl compact label={"How “" + piece.title + "” is used"} items={MODES} value={mode} onChange={(value) => onMode(value as ComposeMode)} /> : null}
        {piece.shareProblem ? <span>{piece.shareProblem}</span> : null}
        {mode === "linked" && piece.clause === null ? <span className="tpl-warn">Makes this a standard clause. {sourceName} will use it too.</span> : null}
        {mode === "linked" && piece.clause !== null ? <span>Uses the standard clause “{piece.clause}”.</span> : null}
        {mode === "own" && piece.holds.length > 0 ? <span>{"Inside it, " + piece.holds.map((name) => "“" + name + "”").join(", ") + (piece.holds.length === 1 ? " stays a standard clause." : " stay standard clauses.")}</span> : null}
      </div>
      <div className="acts">
        <Button variant="ghost" icon="arrowUp" aria-label={"Move " + piece.title + " up"} disabled={first} onClick={() => onMove(-1)} />
        <Button variant="ghost" icon="arrowDown" aria-label={"Move " + piece.title + " down"} disabled={last} onClick={() => onMove(1)} />
      </div>
    </div>
  );
}

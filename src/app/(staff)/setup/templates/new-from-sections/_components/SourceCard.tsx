"use client";

import { Button, Card } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { countNoun } from "@/lib/labels/count-noun";
import type { ComposePiece, ComposeSource } from "@/lib/templates/compose/compose-types";

export interface SourceCardProps {
  source: ComposeSource;
  /** The places of its picked parts. */
  picked: ReadonlySet<number>;
  open: boolean;
  onToggle: () => void;
  onPick: (piece: ComposePiece) => void;
}

// One template to pick from: its name, how many of its sections are picked, and (when open) a tick for each. A section that cannot be used is
// greyed and says why.
export function SourceCard({ source, picked, open, onToggle, onPick }: SourceCardProps) {
  const empty = source.pieces.length === 0;
  return (
    <Card
      title={source.name}
      subtitle={(source.active ? "" : "Switched off. ") + (empty ? "It has no text yet." : countNoun(picked.size, "section") + " picked")}
      actions={
        empty ? null : (
          <Button onClick={onToggle} aria-expanded={open} aria-label={(open ? "Close " : "Show sections of ") + source.name}>
            {open ? "Close" : "Show sections"}
          </Button>
        )
      }
    >
      {open ? (
        <div className="list">
          {source.pieces.map((piece) => (
            <label key={piece.index} className={cx("li wiz-pick", picked.has(piece.index) && "on")}>
              <input type="checkbox" checked={picked.has(piece.index)} disabled={piece.problem !== null} onChange={() => onPick(piece)} />
              <span className="a">
                <b>{piece.title}</b>
                <span>{piece.problem ?? (piece.clause ? "Standard clause. " : "") + (piece.preview || "No text yet")}</span>
              </span>
            </label>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

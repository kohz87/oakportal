"use client";

import { useState } from "react";
import { readTypedStops } from "./read-typed-stops";

export interface TabStopsBoxProps {
  /** "default": the usual stops only; null: the selected paragraphs differ. */
  value: readonly number[] | "default" | null;
  /** undefined: back to the usual stops. */
  onPick: (stops: number[] | undefined) => void;
}

// Where the tabs of a paragraph go to, in points from the left edge of the text, typed with commas between them. Enter or leaving the box sets them, and an empty box leaves the usual ones.
export function TabStopsBox({ value, onPick }: TabStopsBoxProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const now = Array.isArray(value) ? value.join(", ") : "";
  const settle = () => {
    const stops = typed === null || typed.trim() === now ? null : readTypedStops(typed);
    setTyped(null);
    if (stops) onPick(stops.length > 0 ? stops : undefined);
  };
  return (
    <label className="tpl-space-row">
      <span>Tab stops (pt)</span>
      <input
        className="input"
        type="text"
        autoComplete="off"
        placeholder={value === null ? "Mixed" : "Every 36"}
        value={typed ?? now}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={settle}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          settle();
        }}
      />
    </label>
  );
}

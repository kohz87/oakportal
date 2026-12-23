"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useToast } from "@/components/ui";
import { MOST_STOPS, STOP_LIMITS } from "@/lib/templates/block-look/tab-stop-limits";
import { readTypedStops } from "./read-typed-stops";

export interface TabStopsBoxProps {
  /** "default": the usual stops only; null: the selected paragraphs differ. */
  value: readonly number[] | "default" | null;
  /** undefined: back to the usual stops. */
  onPick: (stops: number[] | undefined) => void;
}

// Where the tabs of a paragraph go to, in points from the left edge of the text, typed with commas between them. Enter or leaving the box sets them, Escape does not, and an empty box leaves the usual ones. Stops that can't be set are told,
// in a message of its own because the menu may be closing.
export function TabStopsBox({ value, onPick }: TabStopsBoxProps) {
  const { toast } = useToast();
  const [typed, setTyped] = useState<string | null>(null);
  const now = Array.isArray(value) ? value.join(", ") : "";
  const settle = () => {
    setTyped(null);
    if (typed === null || typed.trim() === now) return;
    const stops = readTypedStops(typed);
    if (stops) onPick(stops.length > 0 ? stops : undefined);
    else toast("The tab stops were not changed. Type up to " + MOST_STOPS + " numbers above 0 and up to " + STOP_LIMITS.most + ", in points, with commas between them.");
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
          // At once, for the menu closes on this very key and takes what is typed then.
          if (event.key === "Escape") flushSync(() => setTyped(null));
          if (event.key !== "Enter") return;
          event.preventDefault();
          settle();
        }}
      />
    </label>
  );
}

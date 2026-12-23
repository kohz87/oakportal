"use client";

import { useState } from "react";
import { flushSync } from "react-dom";

export interface PointsBoxProps {
  label: string;
  /** "default": the template's; null: the selected paragraphs differ. */
  value: number | "default" | null;
  /** undefined: back to the template's. */
  onPick: (points: number | undefined) => void;
}

// A space in points, typed. Enter or leaving the box sets it, Escape does not, an empty box gives it back to the template, and anything that is no number of points changes nothing.
export function PointsBox({ label, value, onPick }: PointsBoxProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const settle = () => {
    const text = typed?.trim().replace(",", ".").replace(/\s*pt$/i, "");
    setTyped(null);
    if (text === undefined) return;
    if (text === "") return value === "default" ? undefined : onPick(undefined);
    const points = Math.round(Number(text) * 2) / 2;
    if (/^\d+(\.\d+)?$/.test(text) && points <= 400 && points !== value) onPick(points);
  };
  return (
    <label className="tpl-space-row">
      <span>{label}</span>
      <input
        className="input"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder={value === "default" ? "Template" : "Mixed"}
        value={typed ?? (typeof value === "number" ? String(value) : "")}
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

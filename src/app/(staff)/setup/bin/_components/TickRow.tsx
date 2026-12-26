"use client";

// The box that ticks one row of a list, for the actions on ticked rows.
export function TickRow({ name, ticked, onToggle }: { name: string; ticked: boolean; onToggle: () => void }) {
  return <input type="checkbox" aria-label={"Select " + name} checked={ticked} onChange={onToggle} />;
}

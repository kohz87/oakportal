"use client";

import { useEffect, useRef } from "react";
import { Button, Card } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";

export interface SelectedCardProps {
  /** What they are, one and several. */
  noun: [string, string];
  /** What is picked, in its order. */
  items: readonly { id: string; name: string }[];
  /** The quiet line while nothing is. */
  empty: string;
  onRemove: (id: string) => void;
}

// What was picked in this step, beside the list it was picked from: how many, in order, each with a button to take it out again. The keyboard goes on to the next one when one
// goes, and to the heading when the last one did.
export function SelectedCard({ noun, items, empty, onRemove }: SelectedCardProps) {
  const box = useRef<HTMLDivElement>(null);
  const removed = useRef<{ id: string; at: number } | null>(null);
  useEffect(() => {
    const gone = removed.current;
    // Taking one out may be asked about first, and may be called off.
    if (!gone || items.some(({ id }) => id === gone.id)) return;
    removed.current = null;
    const buttons = box.current?.querySelectorAll<HTMLElement>("button") ?? [];
    const next = buttons[Math.min(gone.at, buttons.length - 1)] ?? box.current?.closest("section")?.querySelector<HTMLElement>("h2");
    if (next?.tagName === "H2") next.tabIndex = -1;
    next?.focus();
  }, [items]);
  return (
    <Card title="Selected" subtitle={items.length === 0 ? undefined : countNoun(items.length, ...noun)} className={items.length > 0 ? "card-chosen" : undefined}>
      <div ref={box}>
        {items.length === 0 ? (
          <p className="mut">{empty}</p>
        ) : (
          <ol className="list selected-list" aria-label="Selected">
            {items.map(({ id, name }, at) => (
              <li key={id} className="li">
                <span className="a">{name}</span>
                <Button
                  size="sm"
                  aria-label={"Remove " + name}
                  title={"Remove " + name}
                  onClick={() => {
                    removed.current = { id, at };
                    onRemove(id);
                  }}
                >
                  <span aria-hidden="true">×</span>
                </Button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}

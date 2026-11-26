"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { MAX_FORM_PARTY_ROWS } from "../_lib/party-fields";

export interface RepeatableRowsProps {
  title: string;
  subtitle: string;
  /** What a row is, lower case, for the buttons: "officer". */
  noun: string;
  initialCount: number;
  renderRow: (position: number) => ReactNode;
}

// A card of repeatable rows the person adds and removes. Rows have stable keys so typed text stays with its row;
// the position (the number in the field names) closes up when a row is removed.
export function RepeatableRows({ title, subtitle, noun, initialCount, renderRow }: RepeatableRowsProps) {
  const next = useRef(initialCount);
  const [ids, setIds] = useState<number[]>(() => Array.from({ length: initialCount }, (_, index) => index));
  return (
    <Card title={title} subtitle={subtitle} className="co-full">
      {ids.length === 0 ? <p className="foot-note">None added. You can also add them later on the company page.</p> : null}
      {ids.map((id, position) => (
        <div key={id} className="co-party-row">
          {renderRow(position)}
          <div className="acts">
            <Button size="sm" variant="ghost" onClick={() => setIds(ids.filter((other) => other !== id))}>
              {"Remove " + noun + " " + (position + 1)}
            </Button>
          </div>
        </div>
      ))}
      <div className="acts">
        <Button
          size="sm"
          icon="plus"
          disabled={ids.length >= MAX_FORM_PARTY_ROWS}
          onClick={() => {
            setIds([...ids, next.current]);
            next.current += 1;
          }}
        >
          {"Add " + noun}
        </Button>
      </div>
    </Card>
  );
}

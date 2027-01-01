"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { MoveGrip } from "@/components/sections/MoveGrip";
import { MoveItems } from "@/components/sections/MoveItems";
import { useSectionDrag } from "@/components/sections/use-section-drag";
import { cx } from "@/components/ui/cx";
import { MoreMenu } from "@/components/ui/MoreMenu";
import { ToggleRow } from "../../esigning/new/_components/ToggleRow";
import type { LivePeopleRow } from "../_lib/live-people-lists";

export interface PeopleRowsProps {
  rows: readonly LivePeopleRow[];
  /** They stand under their section (PeopleList). */
  inSection?: boolean;
  disabled: boolean;
  onSwitch: (row: LivePeopleRow, on: boolean) => void;
  /** keys: everybody in the list in the order after the move. Left out for a list whose order is not set here. */
  onOrder?: (keys: string[]) => void;
  /** What stands under a person. */
  under: (row: LivePeopleRow) => ReactNode;
}

// The people of one list in the order they print, each with a switch, moved as the sections of a document are: by the handle, the arrow keys on it, or the menu. Whoever is switched off has a place too.
export function PeopleRows({ rows, inSection = false, disabled, onSwitch, onOrder, under }: PeopleRowsProps) {
  const list = useRef<HTMLOListElement>(null);
  const [news, setNews] = useState("");
  const [stepped, setStepped] = useState<{ key: string } | null>(null);
  const keys = rows.map((row) => row.key);
  const move = (from: number, index: number) => {
    const row = rows[from];
    if (!row || disabled || index < 0 || index >= rows.length) return;
    onOrder?.(keys.toSpliced(from, 1).toSpliced(index, 0, row.key));
    setNews(row.name + " is now " + (index + 1) + " of " + rows.length + ".");
  };
  // A person who moves by a key or the menu stays in sight.
  useEffect(() => {
    if (stepped) list.current?.querySelector("[data-person=" + CSS.escape(stepped.key) + "]")?.scrollIntoView({ block: "nearest" });
  }, [stepped]);
  const { drag, handle } = useSectionDrag(list, move);
  const isMovable = onOrder !== undefined && rows.length > 1;
  return (
    <>
      <ol className="live-people-rows" ref={list}>
        {rows.map((row, at) => {
          const step = (by: -1 | 1) => {
            move(at, at + by);
            setStepped({ key: row.key });
          };
          return (
            <li key={row.key} className={cx("live-switch", isMovable && "is-movable")} data-person={row.key}>
              <div className={cx("live-person", !inSection && "secs-item", drag?.from === at && "drag", drag && drag.index !== drag.from && drag.row === at && "drop-" + drag.edge)}>
                <div className="live-person-row secs-row">
                  {isMovable && !inSection ? <MoveGrip id={row.key} name={row.name} onHandle={handle(at)} onStep={step} /> : null}
                  <ToggleRow label={row.name} detail={row.note || undefined} checked={row.on} disabled={disabled} onChange={(on) => onSwitch(row, on)} />
                  {isMovable ? <MoreMenu label={"More for " + row.name}>{(close) => <MoveItems first={at === 0} last={at === rows.length - 1} close={close} onStep={step} />}</MoreMenu> : null}
                </div>
              </div>
              {under(row)}
            </li>
          );
        })}
      </ol>
      <span className="sr-only" role="status">
        <Fragment key={news}>{news}</Fragment>
      </span>
    </>
  );
}

"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { Button, Icon } from "@/components/ui";
import type { SectionRowData } from "./section-row-data";
import { SectionRow } from "./SectionRow";
import { useSectionDrag } from "./use-section-drag";

export interface SectionRowsProps {
  rows: readonly SectionRowData[];
  chosen: string | null;
  hot: string | null;
  canEdit: boolean;
  /** Said after the name on each switch. */
  switchWords?: string;
  onChoose: (id: string | null) => void;
  onHot: (id: string | null) => void;
  onSwitch: (id: string, on: boolean) => void;
  /** index: its place in the list after the move, from 0. */
  onMove: (id: string, index: number) => void;
  /** index: the place the new sections get. Left out where none can be added. */
  onAdd?: (index: number) => void;
  menuBefore?: (row: SectionRowData, close: () => void) => ReactNode;
  menuAfter?: (row: SectionRowData, close: () => void) => ReactNode;
  under?: (row: SectionRowData) => ReactNode;
  /** Said to a screen reader after a change that is not made in the list itself, such as an undo. */
  said?: string;
}

// The sections of a template or of a document in the order they print. Each can be chosen, switched, moved (by its handle, the arrow keys on it, or its menu) and has more in its menu; a "+" between
// two adds there. It holds no sections itself: whoever draws it keeps them.
export function SectionRows({ rows, chosen, hot, canEdit, switchWords, onChoose, onHot, onSwitch, onMove, onAdd, menuBefore, menuAfter, under, said = "" }: SectionRowsProps) {
  const list = useRef<HTMLOListElement>(null);
  const [news, setNews] = useState({ words: "", said });
  const move = (from: number, index: number) => {
    const row = rows[from];
    if (!row || index < 0 || index >= rows.length) return;
    onMove(row.id, index);
    setNews({ words: row.name + " is now " + (index + 1) + " of " + rows.length + ".", said });
  };
  const { drag, handle } = useSectionDrag(list, move);
  return (
    <>
      {rows.length > 0 ? (
        <ol className="secs" ref={list}>
          {rows.map((row, at) => (
            <li key={row.id}>
              <SectionRow
                row={row}
                chosen={chosen === row.id}
                hot={hot === row.id}
                switchWords={switchWords}
                canEdit={canEdit}
                first={at === 0}
                last={at === rows.length - 1}
                dragged={drag?.from === at}
                drop={drag && drag.index !== drag.from && drag.row === at ? drag.edge : null}
                onHandle={handle(at)}
                onChoose={() => onChoose(chosen === row.id ? null : row.id)}
                onHot={(on) => onHot(on ? row.id : null)}
                onSwitch={(on) => {
                  onSwitch(row.id, on);
                  setNews({ words: row.name + " is " + (on ? "on." : "off."), said });
                }}
                onStep={(by) => move(at, at + by)}
                menuBefore={menuBefore && ((close) => menuBefore(row, close))}
                menuAfter={menuAfter && ((close) => menuAfter(row, close))}
                under={under?.(row)}
              />
              {canEdit && onAdd && at < rows.length - 1 ? (
                <button type="button" className="secs-gap" aria-label={"Add section after " + row.name} onClick={() => onAdd(at + 1)}>
                  <span>
                    <Icon name="plus" size={12} />
                    <em>Add section</em>
                  </span>
                </button>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {canEdit && onAdd ? (
        <Button className="secs-add" variant={rows.length === 0 ? "primary" : "default"} icon="plus" onClick={() => onAdd(rows.length)}>
          Add section
        </Button>
      ) : null}
      <span className="sr-only" role="status">
        <Fragment key={news.words + said}>{said !== news.said ? said : news.words}</Fragment>
      </span>
    </>
  );
}

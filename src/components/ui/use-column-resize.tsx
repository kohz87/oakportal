"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { ColumnResizeHandle } from "./ColumnResizeHandle";
import { columnResizeCss } from "./column-resize-css";
import { measureColumns, type MeasuredColumns } from "./measure-columns";
import { readStoredWidths } from "./read-stored-widths";
import { resizeColumns, type ColumnPercents } from "./resize-columns";
import { sameColumns } from "./same-columns";
import { writeStoredWidths } from "./write-stored-widths";

export interface ColumnResizeOptions {
  boxRef: RefObject<HTMLElement | null>;
  /** the box's data-box id, used in the CSS selectors */
  boxId: string;
  /** where the widths are saved (the table's column-choice id); none keeps them for the visit only */
  tableId?: string;
  /** anything that changes when the box's children were redrawn (the children element), so the handles are placed again */
  refresh?: unknown;
}

// A header cell that gets a handle, and the table it belongs to.
interface Target {
  key: string;
  th: HTMLTableCellElement;
  table: HTMLTableElement;
}

// A drag in progress: the widths it started from, and the table's measures at the start.
type Drag = MeasuredColumns & {
  base: ColumnPercents;
  key: string;
  moved: boolean;
};

/**
 * Column resizing for one table box: a handle on each resizable header cell's right edge, the widths in state, and the CSS that
 * applies them. Nothing is drawn on the first render (server and client match); after mount the saved widths are read, and the
 * handles are placed in the header cells.
 */
export function useColumnResize({
  boxRef,
  boxId,
  tableId,
  refresh,
}: ColumnResizeOptions): { css: string; handles: ReactNode } {
  const [widths, setWidths] = useState<ColumnPercents | null>(null);
  const [targets, setTargets] = useState<Target[]>([]);
  // The latest widths, read when a drag ends or a key is pressed (a state value could be one render old there).
  const live = useRef<ColumnPercents | null>(null);
  const drag = useRef<Drag | null>(null);
  // The keys of the columns drawn now, read after every draw: widths only apply while they are for exactly these columns.
  // It has no list of dependencies on purpose (columns can change without any prop changing); a string that is the same bails out.
  const [drawnKeys, setDrawnKeys] = useState("");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const table = boxRef.current?.querySelector(
      ":scope > table",
    ) as HTMLTableElement | null;
    setDrawnKeys(
      table ? Object.keys(measureColumns(table).widths).join(",") : "",
    );
  });
  // The widths a drag or key press starts from: the ones in force, or the drawn columns when the set of columns has changed.
  const baseFor = (measured: MeasuredColumns) =>
    live.current && sameColumns(live.current, measured.widths)
      ? live.current
      : measured.widths;

  const show = (next: ColumnPercents | null) => {
    live.current = next;
    setWidths(next);
  };

  // After mount only: the widths this person saved for this table.
  useEffect(() => {
    if (!tableId) return;
    const saved = readStoredWidths(tableId);
    if (!saved) return;
    live.current = saved;
    setWidths(saved);
  }, [tableId]);

  // After mount and whenever the children change or a column is shown or hidden: place a handle in each resizable header cell (the cells measureColumns lists).
  useEffect(() => {
    const table = boxRef.current?.querySelector(
      ":scope > table",
    ) as HTMLTableElement | null;
    if (!table) {
      setTargets([]);
      return;
    }
    const resizable = new Set(measureColumns(table).order);
    const cells = Array.from(
      table.tHead?.rows[0]?.cells ?? [],
    ) as HTMLTableCellElement[];
    setTargets(
      cells
        .filter((th) => resizable.has(th.dataset.col ?? ""))
        .map((th) => ({ key: th.dataset.col!, th, table })),
    );
  }, [boxRef, refresh, drawnKeys]);

  const start = (target: Target) => {
    const measured = measureColumns(target.table);
    drag.current = {
      ...measured,
      base: baseFor(measured),
      key: target.key,
      moved: false,
    };
  };

  const move = (deltaPx: number) => {
    const current = drag.current;
    if (!current || current.totalPx <= 0) return;
    current.moved = true;
    show(
      resizeColumns(
        current.base,
        current.order,
        current.key,
        (deltaPx / current.totalPx) * 100,
        current.mins,
      ),
    );
  };

  const end = () => {
    const current = drag.current;
    drag.current = null;
    if (tableId && current?.moved) writeStoredWidths(tableId, live.current);
  };

  const key = (target: Target, deltaPx: number) => {
    const measured = measureColumns(target.table);
    if (measured.totalPx <= 0) return;
    const next = resizeColumns(
      baseFor(measured),
      measured.order,
      target.key,
      (deltaPx / measured.totalPx) * 100,
      measured.mins,
    );
    show(next);
    if (tableId) writeStoredWidths(tableId, next);
  };

  const reset = () => {
    show(null);
    if (tableId) writeStoredWidths(tableId, null);
  };

  // The aria values in px are read once for all the handles of this draw.
  const measured = targets[0] ? measureColumns(targets[0].table) : null;
  const handles = targets.map((target) => {
    if (!measured) return null;
    // This width, its minimum, and how far it may grow before its partner reaches its minimum.
    const index = measured.order.indexOf(target.key);
    const partner = measured.order[index + 1] ?? measured.order[index - 1];
    const px = (percent: number) => (percent * measured.totalPx) / 100;
    const now = px(measured.widths[target.key] ?? 0);
    const spare =
      partner === undefined || index < 0
        ? 0
        : px((measured.widths[partner] ?? 0) - (measured.mins[partner] ?? 0));
    return createPortal(
      <ColumnResizeHandle
        key={target.key}
        label={(target.th.textContent ?? "").trim()}
        now={now}
        min={px(measured.mins[target.key] ?? 0)}
        max={now + spare}
        onStart={() => start(target)}
        onMove={move}
        onEnd={end}
        onKey={(deltaPx) => key(target, deltaPx)}
        onReset={reset}
      />,
      target.th,
      target.key,
    );
  });

  const drawn = Object.fromEntries(
    drawnKeys
      .split(",")
      .filter(Boolean)
      .map((key) => [key, 0]),
  );
  return {
    css:
      widths && sameColumns(widths, drawn)
        ? columnResizeCss(boxId, widths)
        : "",
    handles,
  };
}

"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { FitColumn } from "./columns-to-hide";
import { fitTable } from "./fit-table";
import { fitWrappedTable } from "./fit-wrapped-table";
import { hiddenColumnCss } from "./hidden-column-css";
import { HiddenColumnsNote } from "./HiddenColumnsNote";
import { trackAddedColumns, type SeenColumns } from "./track-added-columns";
import { useColumnResize } from "./use-column-resize";
import { useFontLoads } from "./use-font-loads";

export interface ScrollBoxProps {
  /** The columns drawn, in order, with the width each needs. */
  columns: readonly FitColumn[];
  /** Width beyond the columns: the row-actions cell. */
  extraPx: number;
  /** Column keys to hide first; the others go from the right. */
  hideFirst?: readonly string[];
  /** The table has no set column widths: its cells wrap, so only its measured width says what fits. */
  wrapping?: boolean;
  /** No note under the table (it has no rows). */
  quiet?: boolean;
  /** Where dragged column widths are saved (the table's column-choice id); none keeps them for the visit only. */
  tableId?: string;
  children: ReactNode;
}

// The box of a DataTable. From 768px up the table stays a table: the box hides the least important columns until the rest fit,
// names them under the table with "Show all columns", and marks itself data-over (scroll sideways) only when the table is still
// too wide (fit-table.ts decides, or fit-wrapped-table.ts for wrapping cells; this only measures). The Columns chooser and its saved choice are never touched; phone cards
// keep every column. Until the first measure (no data-ready) a wide table can be scrolled, so nothing is cut off.
export function ScrollBox({ columns, extraPx, hideFirst, wrapping, quiet, tableId, children }: ScrollBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const resize = useColumnResize({ boxRef: ref, boxId: id, tableId, refresh: children });
  const [width, setWidth] = useState(0);
  const [measured, setMeasured] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const keys = columns.map((column) => column.key).join(" ");
  const [seen, setSeen] = useState<SeenColumns>({ keys, added: [] });
  // A timeout runs after every mount effect, the saved column choice's included, so only later changes count as ticks.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true));
    return () => clearTimeout(timer);
  }, []);
  if (keys && keys !== seen.keys) setSeen(trackAddedColumns(seen, keys, settled));
  // A wrapping table starts again from the full table when its width, columns, rows or fonts change.
  const fonts = useFontLoads();
  const [ladder, setLadder] = useState({ width, keys, children, fonts, step: 0 });
  if (ladder.width !== width || ladder.keys !== keys || ladder.children !== children || ladder.fonts !== fonts) setLadder({ width, keys, children, fonts, step: showAll ? ladder.step : 0 });
  const estimated = fitTable({ width, columns, extraPx, hideFirst, justAdded: seen.added, showAll, measured });
  const wrapped = fitWrappedTable({ width, measured, columns, hideFirst, justAdded: seen.added, showAll, step: ladder.step });
  const fit = wrapping ? { ...wrapped, need: estimated.need, stretch: false } : { ...estimated, tight: false };
  // Measured before the first paint after loading, so the full table does not flash before its columns hide. The table is
  // watched too: sorting, paging or a refresh can widen it without resizing the box.
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => {
      setWidth(box.clientWidth);
      setMeasured(box.querySelector("table")?.scrollWidth ?? 0);
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    const table = box.querySelector("table");
    if (table) watcher.observe(table);
    return () => watcher.disconnect();
  }, []);
  // What is drawn changed: read the table's width again.
  const hiddenKeys = fit.hidden.join(" ");
  useLayoutEffect(() => {
    setMeasured(ref.current?.querySelector("table")?.scrollWidth ?? 0);
  }, [hiddenKeys, fit.stretch, fit.tight, keys]);
  // After each draw: a wrapping table still wider than its box takes the next step, before anything is painted. The width is read
  // from the page here, as the state may be one draw behind. "Show all" ends once everything fits.
  useLayoutEffect(() => {
    const box = ref.current;
    const table = box?.querySelector("table");
    if (!box || !table) return;
    const now = { width: box.clientWidth, measured: table.scrollWidth, columns, hideFirst, justAdded: seen.added, showAll, step: ladder.step };
    if (!wrapping) {
      if (showAll && fit.showAll !== showAll) setShowAll(fit.showAll);
      return;
    }
    const after = fitWrappedTable(now);
    if (now.width !== width) return;
    if (after.next !== ladder.step) setLadder({ ...ladder, step: after.next });
    else if (after.showAll !== showAll) {
      // Everything fits again: the full table is drawn as designed, then measured afresh.
      setShowAll(after.showAll);
      setLadder({ ...ladder, step: 0 });
    }
  }, [columns, hideFirst, seen.added, showAll, ladder, wrapping, width, measured, fit.showAll]);
  return (
    <>
      <div
        ref={ref}
        className="t-scroll"
        data-box={id}
        data-ready={width > 0 ? "" : undefined}
        data-over={fit.over ? "" : undefined}
        data-stretch={fit.stretch ? "" : undefined}
        data-tight={fit.tight ? "" : undefined}
        style={{ "--t-need": fit.need + "px" } as CSSProperties}
      >
        {fit.hidden.length ? <style>{hiddenColumnCss(id, fit.hidden, columns)}</style> : null}
        {resize.css ? <style>{resize.css}</style> : null}
        {children}
        {resize.handles}
      </div>
      <HiddenColumnsNote labels={quiet ? [] : fit.labels} showAll={fit.showAll} onToggle={() => setShowAll((value) => !value)} />
    </>
  );
}

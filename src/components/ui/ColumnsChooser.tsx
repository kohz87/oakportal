"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { MenuPop } from "./MenuPop";
import { resolveVisibleColumns, type ColumnOption } from "./resolve-visible-columns";

export interface ColumnsChooserProps {
  tableId: string;
  columns: ColumnOption[];
  value: string[];
  onChange: (next: string[]) => void;
}

// "Columns n/total" pill button. Opens a small popover with one checkbox per column; required columns stay on. A column
// with an empty label is the unlabelled action column: it is counted (as in the mockup) but has no checkbox.
export function ColumnsChooser({ tableId, columns, value, onChange }: ColumnsChooserProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const shown = resolveVisibleColumns(columns, value);
  const popId = "columns-pop-" + tableId;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle(key: string, checked: boolean) {
    const requested = checked ? [...shown, key] : shown.filter((item) => item !== key);
    onChange(resolveVisibleColumns(columns, requested));
  }

  return (
    <div className="colsel" ref={rootRef}>
      <button
        type="button"
        className="btn sm"
        aria-expanded={open}
        aria-controls={popId}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="columns" size={15} />
        Columns {shown.length}/{columns.length}
      </button>
      {open ? (
        <MenuPop label="Columns" id={popId}>
          {columns.filter((column) => column.label !== "").map((column) => (
            <label key={column.key}>
              <input
                type="checkbox"
                checked={shown.includes(column.key)}
                disabled={column.required === true}
                onChange={(event) => toggle(column.key, event.target.checked)}
              />
              {column.label}
            </label>
          ))}
        </MenuPop>
      ) : null}
    </div>
  );
}

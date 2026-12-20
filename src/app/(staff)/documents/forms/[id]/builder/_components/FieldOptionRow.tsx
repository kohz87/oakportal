"use client";

import { useState, type DragEvent } from "react";
import { Button, Field, TextArea, TextInput, TogglePill } from "@/components/ui";
import type { OptionDraft } from "../_lib/option-draft";
import { FieldOptionChildren } from "./FieldOptionChildren";

// The drag type a row carries, so only option rows take a drop.
export const DRAG_TYPE = "text/x-oak-option";

export interface FieldOptionRowProps {
  row: OptionDraft;
  index: number;
  count: number;
  isChoiceMultiple: boolean;
  // A dropdown takes one plain value per option: no Other box and no nested choices.
  isDropdown?: boolean;
  // Called with the row's position now and where it should go (the buttons and a drop both use it).
  onChange: (next: OptionDraft, clearOthers?: boolean) => void;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
  onPasteLines: (lines: string[]) => void;
}

// One choice in the builder: its label, the flags, the Other box, the tooltip and detail, nested choices, moving and removing.
// Every control has a name with its row number, and at 390px the controls stack.
export function FieldOptionRow({ row, index, count, isChoiceMultiple, isDropdown = false, onChange, onMove, onRemove, onPasteLines }: FieldOptionRowProps) {
  const [more, setMore] = useState(false);
  const rowNumber = index + 1;
  const [over, setOver] = useState(false);
  // Only the handle starts a drag, so the text in the row can still be selected.
  const onDragStart = (event: DragEvent<HTMLButtonElement>) => {
    event.dataTransfer.setData(DRAG_TYPE, String(index));
    event.dataTransfer.effectAllowed = "move";
    const rowElement = event.currentTarget.closest(".opt-row");
    if (rowElement) event.dataTransfer.setDragImage(rowElement, 0, 0);
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!Array.from(event.dataTransfer.types).includes(DRAG_TYPE)) return;
    event.preventDefault();
    setOver(true);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    setOver(false);
    const raw = event.dataTransfer.getData(DRAG_TYPE);
    if (!raw) return;
    event.preventDefault();
    const from = Number(raw);
    if (Number.isInteger(from) && from !== index) onMove(from, index);
  };
  return (
    <div className={"opt-row" + (over ? " drag-over" : "")} onDragOver={onDragOver} onDragLeave={() => setOver(false)} onDrop={onDrop} data-row-id={row.rowId}>
      <div className="opt-row-main">
        <button type="button" className="opt-handle" draggable onDragStart={onDragStart} aria-label={"Drag choice " + rowNumber}>
          ⋮⋮
        </button>
        <TextInput
          aria-label={"Choice " + rowNumber + " label"}
          value={row.label}
          onChange={(event) => onChange({ ...row, label: event.target.value })}
          onPaste={(event) => {
            const text = event.clipboardData.getData("text");
            if (!text.includes("\n")) return;
            event.preventDefault();
            onPasteLines(text.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== ""));
          }}
        />
        <Button size="sm" aria-label={"Move choice " + rowNumber + " up"} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
          Up
        </Button>
        <Button size="sm" aria-label={"Move choice " + rowNumber + " down"} disabled={index >= count - 1} onClick={() => onMove(index, index + 1)}>
          Down
        </Button>
        <Button size="sm" variant="danger" aria-label={"Remove choice " + rowNumber} onClick={onRemove}>
          Remove
        </Button>
      </div>
      <div className="opt-row-flags">
        <TogglePill label="Selected to start" checked={row.defaultSelected} onChange={(checked) => onChange({ ...row, defaultSelected: checked }, checked && !isChoiceMultiple)} />
        {isChoiceMultiple ? (
          <TogglePill label="Always ticked" checked={row.requiredSelected} onChange={(checked) => onChange({ ...row, requiredSelected: checked })} />
        ) : null}
        {isDropdown ? null : (
          <TogglePill
            label="Other box"
            checked={row.allowTextInput}
            onChange={(checked) => onChange({ ...row, allowTextInput: checked, textInputLabel: checked ? row.textInputLabel ?? "Please specify" : null })}
          />
        )}
      </div>
      {row.allowTextInput && !isDropdown ? (
        <TextInput
          aria-label={"Choice " + rowNumber + " Other box label"}
          value={row.textInputLabel ?? ""}
          placeholder="Please specify"
          onChange={(event) => onChange({ ...row, textInputLabel: event.target.value })}
        />
      ) : null}
      {row.hasRule ? <p className="mut">Has its own show rule (kept)</p> : null}
      <div className="opt-row-more">
        <Button size="sm" aria-expanded={more} aria-label={"More for choice " + rowNumber} onClick={() => setMore(!more)}>
          More
        </Button>
        {more ? (
          <>
            <Field label="Tooltip">
              <TextInput
                aria-label={"Choice " + rowNumber + " tooltip"}
                value={row.tooltipText ?? ""}
                onChange={(event) => onChange({ ...row, tooltipText: event.target.value || null })}
              />
            </Field>
            <Field label="Detail text">
              <TextArea
                aria-label={"Choice " + rowNumber + " detail"}
                rows={3}
                value={row.bodyHtml ?? ""}
                onChange={(event) => onChange({ ...row, bodyHtml: event.target.value || null })}
              />
            </Field>
            {isDropdown ? null : <FieldOptionChildren row={row} onChange={onChange} />}
          </>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { countNoun } from "@/lib/labels/count-noun";
import type { OptionDraft } from "../_lib/option-draft";
import { moveOptionRow } from "../_lib/move-option-row";
import { newOptionDraft } from "../_lib/new-option-draft";
import { FieldOptionRow } from "./FieldOptionRow";

export interface FieldOptionEditorField {
  type: string;
  optionDrafts: OptionDraft[];
  linkedPreset: { name: string; optionCount?: number | null } | null;
}

// The choices of a question as rows. The hidden optionRows input carries them as JSON, with each stored origin, so a reworded
// choice keeps its stored value when saved. A question linked to a list is read-only here, with the list's name.
export function FieldOptionEditor({ field, disabledReason }: { field: FieldOptionEditorField; disabledReason?: string }) {
  const [rows, setRows] = useState<OptionDraft[]>(field.optionDrafts);
  const [announcement, setAnnouncement] = useState("");
  const payloadOf = (row: OptionDraft, top = true): Record<string, unknown> => ({
    origin: row.origin,
    originValue: row.originValue,
    label: row.label,
    defaultSelected: row.defaultSelected,
    requiredSelected: row.requiredSelected,
    allowTextInput: row.allowTextInput,
    textInputLabel: row.textInputLabel,
    tooltipText: row.tooltipText,
    bodyHtml: row.bodyHtml,
    childSelectionMode: row.childSelectionMode,
    children: row.children.map((child) => payloadOf(child, false)),
    ...(top ? { openedChildren: row.openedChildren } : {}),
  });
  // Focus to restore after the next render: the new row's label, or the move button the person just used.
  const pendingFocus = useRef<{ rowId: string; selector: string; fallback: string } | null>(null);
  useEffect(() => {
    const wanted = pendingFocus.current;
    pendingFocus.current = null;
    if (!wanted || typeof document === "undefined") return;
    const row = document.querySelector<HTMLElement>('[data-row-id="' + wanted.rowId + '"]');
    // A row that lands at an end has that move button disabled, so focus falls back to the other one.
    const target = row?.querySelector<HTMLElement>(wanted.selector + ":not(:disabled)") ?? row?.querySelector<HTMLElement>(wanted.fallback);
    target?.focus();
  }, [rows]);
  // Move, Remove, Add, the nested choices' buttons and a pasted list send no input event, so the drawer is told here.
  const root = useRef<HTMLElement>(null);
  const changed = () => {
    if (root.current) markDialogDirty(root.current);
  };
  const linked = field.linkedPreset !== null;
  const isChoiceMultiple = field.type === "MULTIPLE_CHOICE";
  const readOnly = linked || disabledReason !== undefined;

  // Switching a start pick on in a single choice or dropdown switches the others off, as it can only start with one.
  const update = (index: number, next: OptionDraft, clearOthers = false) => {
    changed();
    setRows((current) => current.map((row, i) => (i === index ? next : clearOthers ? { ...row, defaultSelected: false } : row)));
  };
  const move = (from: number, to: number) => {
    changed();
    const moved = rows[from];
    if (moved) pendingFocus.current = { rowId: moved.rowId, selector: '[aria-label$="' + (to > from ? "down" : "up") + '"]', fallback: '[aria-label$="' + (to > from ? "up" : "down") + '"]' };
    setRows((current) => moveOptionRow(current, from, to));
    setAnnouncement("Moved to position " + (to + 1) + " of " + rows.length);
  };
  const remove = (index: number) => {
    changed();
    setRows((current) => current.filter((_, i) => i !== index));
  };
  const pasteLines = (index: number, lines: string[]) => {
    changed();
    setRows((current) => [
      ...current.slice(0, index),
      ...lines.map((line) => newOptionDraft(line)),
      ...current.slice(index + 1),
    ]);
  };

  return (
    <section className="opt-editor" ref={root}>
      {linked ? (
        <p className="mut">These choices come from the list “{field.linkedPreset?.name}”{typeof field.linkedPreset?.optionCount === "number" ? " (" + countNoun(field.linkedPreset.optionCount, "choice") + ")" : ""}. Change them in Option lists on the Forms page.</p>
      ) : null}
      {disabledReason ? <p className="mut">{disabledReason}</p> : null}
      {rows.length === 0 && !linked ? <p className="mut">No choices yet. Add the first one.</p> : null}
      {rows.map((row, index) => (
        <FieldOptionRow
          key={row.rowId}
          row={row}
          index={index}
          count={rows.length}
          isChoiceMultiple={isChoiceMultiple}
          isDropdown={field.type === "DROPDOWN"}
          onChange={(next, clearOthers) => update(index, next, clearOthers)}
          onMove={move}
          onRemove={() => remove(index)}
          onPasteLines={(lines) => pasteLines(index, lines)}
        />
      ))}
      {readOnly ? null : (
        <Button
          onClick={() => {
            changed();
            const added = newOptionDraft("");
            pendingFocus.current = { rowId: added.rowId, selector: 'input[aria-label$="label"]', fallback: "input" };
            setRows((current) => [...current, added]);
          }}
        >
          Add choice
        </Button>
      )}
      {readOnly ? null : <input type="hidden" name="optionsOpenedWith" value={JSON.stringify(field.optionDrafts.map((draft) => draft.originValue ?? ""))} />}
      {readOnly ? null : <input type="hidden" name="optionRows" value={JSON.stringify(rows.map((row) => payloadOf(row)))} />}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
  );
}

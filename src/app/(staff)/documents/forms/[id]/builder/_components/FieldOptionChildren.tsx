"use client";

import { Button, SegmentedControl, TextInput, TogglePill } from "@/components/ui";
import type { OptionDraft } from "../_lib/option-draft";
import { newOptionDraft } from "../_lib/new-option-draft";

// The nested choices under one option. One level only: a nested choice has no nested choices of its own.
export function FieldOptionChildren({ row, onChange }: { row: OptionDraft; onChange: (next: OptionDraft) => void }) {
  // "Pick one" has one start pick and one always-ticked choice: switching one on switches the same flag off on the others.
  const setChild = (index: number, next: OptionDraft) => {
    const single = row.childSelectionMode === "single";
    const was = row.children[index];
    const turnedOnDefault = single && next.defaultSelected && !was?.defaultSelected;
    const turnedOnLocked = single && next.requiredSelected && !was?.requiredSelected;
    onChange({
      ...row,
      children: row.children.map((child, i) =>
        i === index ? next : { ...child, defaultSelected: turnedOnDefault ? false : child.defaultSelected, requiredSelected: turnedOnLocked ? false : child.requiredSelected },
      ),
    });
  };
  const removeChild = (index: number) => {
    onChange({ ...row, children: row.children.filter((_, i) => i !== index) });
  };
  return (
    <fieldset className="opt-children">
      <legend>Nested choices</legend>
      <SegmentedControl
        label="How people pick nested choices"
        items={[
          { value: "single", label: "Pick one" },
          { value: "multiple", label: "Pick several" },
        ]}
        value={row.childSelectionMode}
        onChange={(value) => onChange({ ...row, childSelectionMode: value === "single" ? "single" : "multiple" })}
      />
      {row.children.map((child, index) => (
        <div className="opt-child" key={child.rowId}>
          <TextInput
            aria-label={"Nested choice " + (index + 1) + " label"}
            value={child.label}
            onChange={(event) => setChild(index, { ...child, label: event.target.value })}
          />
          <TogglePill label="Selected to start" checked={child.defaultSelected} onChange={(checked) => setChild(index, { ...child, defaultSelected: checked })} />
          <TogglePill label="Always ticked" checked={child.requiredSelected} onChange={(checked) => setChild(index, { ...child, requiredSelected: checked })} />
          <TogglePill
            label="Other box"
            checked={child.allowTextInput}
            onChange={(checked) => setChild(index, { ...child, allowTextInput: checked, textInputLabel: checked ? child.textInputLabel ?? "Please specify" : null })}
          />
          <Button size="sm" variant="danger" aria-label={"Remove nested choice " + (index + 1)} onClick={() => removeChild(index)}>
            Remove
          </Button>
        </div>
      ))}
      <Button size="sm" onClick={() => onChange({ ...row, children: [...row.children, newOptionDraft("")] })}>
        Add nested choice
      </Button>
    </fieldset>
  );
}

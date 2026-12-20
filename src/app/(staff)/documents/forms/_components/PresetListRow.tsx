"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog, Dialog, Pill, TextInput } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { deleteOptionPresetAction } from "../actions/delete-option-preset-action";
import { renameOptionPresetAction } from "../actions/rename-option-preset-action";
import { PresetListForm } from "./PresetListForm";

export interface PresetListSummary {
  id: string;
  name: string;
  optionCount: number;
  isProtected: boolean;
  canReplace: boolean;
  canRename: boolean;
  usage: number;
  /** Set for the SSIC list: its codes are managed on the setup page. */
  managedElsewhereHref?: string;
}

// One list in the lists dialog: its name and count, what uses it, and Rename, Replace with CSV and Delete. A disabled button says why in words.
export function PresetListRow({ preset, canEdit = true, onChanged }: { preset: PresetListSummary; canEdit?: boolean; onChanged: () => void }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(preset.name);
  const [replacing, setReplacing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const usageText = preset.usage === 0 ? "Not used" : "Used by " + preset.usage + (preset.usage === 1 ? " question" : " questions");

  const saveName = () => {
    startTransition(async () => {
      const result = await renameOptionPresetAction({ presetId: preset.id, name });
      if (result?.ok) {
        setRenaming(false);
        setMessage(null);
        onChanged();
      } else setMessage(result?.ok === false ? result.error : "The list could not be renamed.");
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await deleteOptionPresetAction({ presetId: preset.id });
      setDeleting(false);
      if (result?.ok) onChanged();
      else setMessage(result?.ok === false ? result.error : "The list could not be deleted.");
    });
  };

  return (
    <div className="preset-row">
      <div className="preset-row-head">
        {renaming ? (
          <TextInput
            aria-label={"Name for " + preset.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") saveName();
              if (event.key === "Escape") {
                setName(preset.name);
                setRenaming(false);
              }
            }}
            autoFocus
          />
        ) : (
          <strong>{preset.name}</strong>
        )}
        {preset.isProtected ? <Pill tone="grey">Built in</Pill> : null}
      </div>
      <p className="mut">
        {countNoun(preset.optionCount, "option")} · {usageText}
      </p>
      {message ? <p role="alert" className="field-error">{message}</p> : null}
      <div className="acts">
        {preset.managedElsewhereHref ? (
          <a href={preset.managedElsewhereHref}>Manage the codes on the setup page</a>
        ) : null}
        {canEdit ? (
          <>
        {preset.canRename ? (
          renaming ? (
            <Button onClick={saveName} disabled={pending}>Save name</Button>
          ) : (
            <Button onClick={() => setRenaming(true)}>Rename</Button>
          )
        ) : (
          <Button disabled reason={preset.isProtected ? "Built-in lists cannot be renamed" : undefined}>Rename</Button>
        )}
        {preset.canReplace ? (
          <Button onClick={() => setReplacing(true)}>Replace with CSV</Button>
        ) : null}
        <Button
          variant="danger"
          disabled={preset.usage > 0 || preset.isProtected}
          reason={preset.isProtected ? "Built-in lists cannot be deleted" : preset.usage > 0 ? usageText : undefined}
          onClick={() => setDeleting(true)}
        >
          Delete
        </Button>
          </>
        ) : null}
      </div>
      <Dialog open={replacing} onClose={() => setReplacing(false)} label={"Replace " + preset.name}>
        <h2>Replace {preset.name}</h2>
        <PresetListForm
          mode="replace"
          presetId={preset.id}
          onDone={() => {
            setReplacing(false);
            onChanged();
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={deleting}
        title={"Delete " + preset.name + "?"}
        confirmLabel="Delete list"
        danger
        pending={pending}
        onConfirm={remove}
        onCancel={() => setDeleting(false)}
      >
        <p>This removes the list. Nothing else changes.</p>
      </ConfirmDialog>
    </div>
  );
}

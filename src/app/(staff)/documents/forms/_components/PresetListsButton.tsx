"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog } from "@/components/ui";
import { ensureBuiltInOptionListsAction } from "../actions/ensure-built-in-option-lists-action";
import { PresetListForm } from "./PresetListForm";
import { PresetListRow, type PresetListSummary } from "./PresetListRow";

// Header "Option lists": a dialog to make, replace, rename and delete the reusable option lists for dropdowns and choices.
// Opening it adds the built-in lists the workspace is missing (a person asked to see the lists). Someone who may not edit forms
// still sees the lists, read only.
export function PresetListsButton({ presets, canEdit }: { presets: PresetListSummary[]; canEdit: boolean }) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (!open || !canEdit) return;
    void ensureBuiltInOptionListsAction().then((result) => {
      if (result?.ok) router.refresh();
    });
  }, [open, canEdit, router]);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Option lists</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Option lists">
        <h2>Option lists</h2>
        <p className="mut">Reusable lists of answers for dropdowns and choices. A question that uses a list follows it when the list changes.</p>
        <div className="preset-list">
          {presets.length === 0 ? <p className="mut">No lists yet</p> : null}
          {presets.map((preset) => (
            <PresetListRow key={preset.id} preset={preset} canEdit={canEdit} onChanged={() => router.refresh()} />
          ))}
        </div>
        {creating ? (
          <PresetListForm
            mode="create"
            onDone={() => {
              setCreating(false);
              router.refresh();
            }}
          />
        ) : null}
        <div className="acts">
          {canEdit && !creating ? (
            <Button variant="primary" onClick={() => setCreating(true)}>
              New list
            </Button>
          ) : null}
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}

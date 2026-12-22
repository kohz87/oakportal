"use client";

import { ConfirmDialog } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";

export interface PublishDialogProps {
  open: boolean;
  /** Every template the change reaches. */
  templates: readonly { id: string; name: string }[];
  onConfirm: () => void;
  onCancel: () => void;
}

// Asked before a standard clause that templates use is published: it names every one of them.
export function PublishDialog({ open, templates, onConfirm, onCancel }: PublishDialogProps) {
  return (
    <ConfirmDialog open={open} title={"Change " + countNoun(templates.length, "template") + "?"} confirmLabel="Publish" onConfirm={onConfirm} onCancel={onCancel}>
      <p>These templates use this clause and will have the new wording. Documents already made don&apos;t change.</p>
      <ul className="tpl-sec-names">
        {templates.map((template) => (
          <li key={template.id}>{template.name}</li>
        ))}
      </ul>
    </ConfirmDialog>
  );
}

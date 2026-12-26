"use client";

import { ConfirmDialog } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { SectionUsers } from "@/server/templates/library/list-section-users";
import { SectionUserNames } from "../../_components/SectionUserNames";

export interface PublishDialogProps {
  open: boolean;
  /** Everything the change reaches. */
  users: SectionUsers;
  onConfirm: () => void;
  onCancel: () => void;
}

// Asked before a section that is in use is published: it names every template and service that will have the new words.
export function PublishDialog({ open, users, onConfirm, onCancel }: PublishDialogProps) {
  const { count, templates } = users;
  return (
    <ConfirmDialog open={open} title="Publish this section?" confirmLabel="Publish" onConfirm={onConfirm} onCancel={onCancel}>
      {count > 0 ? <p>{"Its new words reach " + (count === 1 ? "this template" : "these " + countNoun(count, "template")) + (templates.length > 0 ? ":" : ".")}</p> : null}
      <SectionUserNames users={users} />
      <p className="mut">{(count > 0 ? "Each template keeps its own choice of always on, on or off. " : "") + "Documents already made never change."}</p>
    </ConfirmDialog>
  );
}

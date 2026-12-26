"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui";
import type { SectionUsers } from "@/server/templates/library/list-section-users";
import { sectionUsersText } from "../_lib/section-users-text";
import { SectionUserNames } from "./SectionUserNames";

// Where a section is used, in its row: a press names every template and service the person may see.
export function UsedInButton({ name, users }: { name: string; users: SectionUsers | null }) {
  const [open, setOpen] = useState(false);
  if (!users) return <span className="mut">Not used</span>;
  const text = sectionUsersText(users);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" className="live-link" aria-label={"Used in " + text + ": " + name} onClick={() => setOpen(true)}>
        {text}
      </button>
      <ConfirmDialog open={open} title={"Used in " + text} confirmLabel="Close" cancelLabel="Close" confirmHidden onConfirm={close} onCancel={close}>
        <SectionUserNames users={users} />
      </ConfirmDialog>
    </>
  );
}

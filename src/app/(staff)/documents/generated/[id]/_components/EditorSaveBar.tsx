"use client";

import Link from "next/link";
import { Button } from "@/components/ui";

export interface EditorSaveBarProps {
  dirty: boolean;
  pending: boolean;
  backHref: string;
  /** For an editor that is not a form: the Save button calls this instead of submitting. */
  onSave?: () => void;
}

// The line under the editor: what is happening to the text, a way back, and Save. It stays at the bottom of the editor while the page scrolls.
export function EditorSaveBar({ dirty, pending, backHref, onSave }: EditorSaveBarProps) {
  const status = pending ? "Saving..." : dirty ? "Unsaved changes. Saving prints the PDF again." : "All changes saved.";
  return (
    <div className="tpl-save-row stuck">
      <span className="tpl-status" role="status">
        {status}
      </span>
      <Link href={backHref}>Back to document</Link>
      {onSave ? (
        <Button variant="primary" disabled={pending} onClick={onSave}>
          Save
        </Button>
      ) : (
        <Button type="submit" variant="primary" disabled={pending}>
          Save
        </Button>
      )}
    </div>
  );
}

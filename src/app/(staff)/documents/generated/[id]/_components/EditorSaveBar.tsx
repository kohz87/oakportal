"use client";

import { Button } from "@/components/ui";

export interface EditorSaveBarProps {
  dirty: boolean;
  pending: boolean;
  /** For an editor that is not a form: the Save button calls this instead of submitting. */
  onSave?: () => void;
  /** The button's words. */
  label?: string;
  /** Said in place of the usual line. */
  status?: string;
  /** True when there is nothing to save. */
  disabled?: boolean;
}

// The line under the editor: what is happening to the text, and Save. It stays at the bottom of the editor while the page scrolls.
export function EditorSaveBar({ dirty, pending, onSave, label = "Save", status: said, disabled = false }: EditorSaveBarProps) {
  const status = said ?? (pending ? "Saving..." : dirty ? "Unsaved changes. Saving prints the PDF again." : "All changes saved.");
  return (
    <div className="tpl-save-row stuck">
      <span className="tpl-status" role="status">
        {status}
      </span>
      {onSave ? (
        <Button variant="primary" disabled={pending || disabled} onClick={onSave}>
          {label}
        </Button>
      ) : (
        <Button type="submit" variant="primary" disabled={pending || disabled}>
          {label}
        </Button>
      )}
    </div>
  );
}

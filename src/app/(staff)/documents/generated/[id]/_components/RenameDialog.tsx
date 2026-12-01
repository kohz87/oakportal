"use client";

import { Dialog } from "@/components/ui";
import { RenameForm } from "./RenameForm";

export interface RenameDialogProps {
  open: boolean;
  onClose: () => void;
  documentId: string;
  title: string;
}

// The Rename dialog of a generated document. Escape or Cancel closes it without saving anything.
export function RenameDialog({ open, onClose, documentId, title }: RenameDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Rename this document">
      <h2>Rename document</h2>
      <RenameForm documentId={documentId} title={title} onDone={onClose} />
    </Dialog>
  );
}

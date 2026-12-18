"use client";

import { Dialog } from "@/components/ui";
import { CompanyRenameForm } from "./CompanyRenameForm";

export interface CompanyRenameDialogProps {
  open: boolean;
  onClose: () => void;
  companyId: string;
  currentName: string;
  onRenamed: (newName: string) => void;
}

// The "Change company name" dialog. It sits outside the edit form, so its submit never sends the edit form.
export function CompanyRenameDialog({ open, onClose, companyId, currentName, onRenamed }: CompanyRenameDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Change company name">
      <h2>Change company name</h2>
      <CompanyRenameForm companyId={companyId} currentName={currentName} onRenamed={onRenamed} onCancel={onClose} />
    </Dialog>
  );
}

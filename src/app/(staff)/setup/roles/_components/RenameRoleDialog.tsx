"use client";

import { Dialog } from "@/components/ui";
import type { RoleSummary } from "@/server/admin-identity/role-summary";
import { RenameRoleForm } from "./RenameRoleForm";

export interface RenameRoleDialogProps {
  role: RoleSummary;
  onClose: () => void;
}

export function RenameRoleDialog({ role, onClose }: RenameRoleDialogProps) {
  return (
    <Dialog open onClose={onClose} label={"Rename " + role.name}>
      <h2>Rename role</h2>
      <RenameRoleForm role={role} onDone={onClose} />
    </Dialog>
  );
}

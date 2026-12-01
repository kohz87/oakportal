"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ChangeEvent } from "react";
import { clearWizardSessions } from "@/app/(staff)/documents/generate/_lib/clear-wizard-sessions";
import { clearPendingUpload } from "@/app/(staff)/documents/esigning/_lib/clear-pending-upload";
import type { WorkspaceOption } from "./types";

export interface WorkspaceSwitcherProps {
  workspaces: readonly WorkspaceOption[];
  currentId: string;
  /** Server action that updates the signed-in session to the chosen workspace. */
  onSwitch: (workspaceId: string) => Promise<void>;
}

export function WorkspaceSwitcher({ workspaces, currentId, onSwitch }: WorkspaceSwitcherProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    clearPendingUpload();
    clearWizardSessions();
    startTransition(async () => {
      await onSwitch(next);
      router.refresh();
    });
  }

  return (
    <select className="cosel ws-sel" aria-label="Workspace" value={currentId} onChange={handleChange} disabled={pending}>
      {workspaces.map((workspace) => (
        <option key={workspace.id} value={workspace.id}>
          {workspace.name}
        </option>
      ))}
    </select>
  );
}

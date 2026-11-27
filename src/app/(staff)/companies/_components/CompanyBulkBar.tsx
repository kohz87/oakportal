"use client";

import type { SelectOption } from "@/components/ui";
import { CompanyBulkArchive } from "./CompanyBulkArchive";
import { CompanyBulkOwnerForm } from "./CompanyBulkOwnerForm";
import { CompanyBulkStageForm } from "./CompanyBulkStageForm";

export interface CompanyBulkBarProps {
  ids: string[];
  ownerOptions: readonly SelectOption[];
  canUpdate: boolean;
  canDelete: boolean;
  onDone: () => void;
}

// The bar that shows while companies are ticked: assign owner, set stage and archive. A person without the update
// or delete permission does not see the actions that need it (the service checks again).
export function CompanyBulkBar({ ids, ownerOptions, canUpdate, canDelete, onDone }: CompanyBulkBarProps) {
  return (
    <div className="acts co-bulk" role="group" aria-label="Actions for the selected companies">
      <b>{ids.length + " selected"}</b>
      {canUpdate ? <CompanyBulkOwnerForm ids={ids} ownerOptions={ownerOptions} onDone={onDone} /> : null}
      {canUpdate ? <CompanyBulkStageForm ids={ids} onDone={onDone} /> : null}
      {canDelete ? <CompanyBulkArchive ids={ids} onDone={onDone} /> : null}
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Dialog } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import type { MappingDto } from "@/server/coa/to-mapping-dto";
import { deleteMappingAction } from "../actions/delete-mapping-action";
import { updateMappingAction } from "../actions/update-mapping-action";
import { MappingForm } from "./MappingForm";

export interface MappingRowActionsProps {
  mapping: MappingDto;
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// Edit the external code and name, or remove the mapping.
export function MappingRowActions({ mapping, accounts, companies }: MappingRowActionsProps) {
  const [editing, setEditing] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(deleteMappingAction, null);
  return (
    <div className="tools">
      <Button size="sm" icon="pen" onClick={() => setEditing(true)}>
        Edit
      </Button>
      <form action={deleteAction}>
        <input type="hidden" name="mappingId" value={mapping.id} />
        <Button size="sm" type="submit" disabled={deleting}>
          Remove
        </Button>
      </form>
      <FormError state={deleteState} />
      <Dialog open={editing} onClose={() => setEditing(false)} label="Edit mapping">
        <h2>Edit mapping</h2>
        <MappingForm
          action={updateMappingAction}
          mapping={mapping}
          accounts={accounts}
          companies={companies}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </Dialog>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Dialog } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { archiveAccountAction } from "../actions/archive-account-action";
import { updateAccountAction } from "../actions/update-account-action";
import { AccountForm } from "./AccountForm";

export interface AccountRowActionsProps {
  account: AccountDto;
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// Edit for any account; Delete only for accounts that are not system accounts.
export function AccountRowActions({ account, accounts, companies }: AccountRowActionsProps) {
  const [editing, setEditing] = useState(false);
  const [archiveState, archiveAction, archiving] = useActionState(archiveAccountAction, null);
  return (
    <div className="tools">
      <Button size="sm" icon="pen" onClick={() => setEditing(true)}>
        Edit
      </Button>
      {account.isSystem ? null : (
        <form action={archiveAction}>
          <input type="hidden" name="accountId" value={account.id} />
          <Button size="sm" type="submit" disabled={archiving}>
            Delete
          </Button>
        </form>
      )}
      <FormError state={archiveState} />
      <Dialog open={editing} onClose={() => setEditing(false)} label="Edit account">
        <h2>Edit {account.code}</h2>
        <AccountForm
          action={updateAccountAction}
          account={account}
          accounts={accounts}
          companies={companies}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </Dialog>
    </div>
  );
}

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

// One Edit (pen) button per account; Delete sits inside the edit dialog, and only for accounts that are not system accounts.
export function AccountRowActions({ account, accounts, companies }: AccountRowActionsProps) {
  const [editing, setEditing] = useState(false);
  const [archiveState, archiveAction, archiving] = useActionState(archiveAccountAction, null);
  return (
    <>
      <Button size="sm" icon="pen" aria-label={"Edit " + account.code} onClick={() => setEditing(true)}>
        <span className="lbl">Edit</span>
      </Button>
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
        {account.isSystem ? null : (
          <form action={archiveAction} className="acts">
            <input type="hidden" name="accountId" value={account.id} />
            <Button size="sm" type="submit" variant="danger" disabled={archiving}>Delete this account</Button>
            <FormError state={archiveState} />
          </form>
        )}
      </Dialog>
    </>
  );
}

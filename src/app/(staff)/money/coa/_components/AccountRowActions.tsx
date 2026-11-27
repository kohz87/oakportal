"use client";

import { useActionState, useState, type ReactNode } from "react";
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
  /** When given, the row's own content is the button that opens the edit dialog (a row click); otherwise an Edit pen shows. */
  children?: ReactNode;
  /** Controlled mode: the parent opens and closes the dialog, and no trigger shows. */
  controlled?: { open: boolean; onClose: () => void };
}

// The edit dialog of one account, opened by a click on its row (or an Edit pen when there is no row content); Delete sits inside the edit dialog, and only for accounts that are not system accounts.
export function AccountRowActions({ account, accounts, companies, children, controlled }: AccountRowActionsProps) {
  const [editingOwn, setEditingOwn] = useState(false);
  const editing = controlled ? controlled.open : editingOwn;
  const setEditing = (value: boolean) => (controlled && !value ? controlled.onClose() : setEditingOwn(value));
  const [archiveState, archiveAction, archiving] = useActionState(archiveAccountAction, null);
  return (
    <>
      {children ? (
        <button type="button" className="coa-head" aria-haspopup="dialog" title={"Edit " + account.code} onClick={() => setEditing(true)}>
          {children}
        </button>
      ) : controlled ? null : (
        <Button size="sm" icon="pen" aria-label={"Edit " + account.code} title={"Edit " + account.code} onClick={() => setEditing(true)} />
      )}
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

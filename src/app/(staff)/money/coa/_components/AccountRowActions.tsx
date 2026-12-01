"use client";

import { useActionState, useState, type ReactNode } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Dialog } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { archiveAccountAction } from "../actions/archive-account-action";
import { updateAccountAction } from "../actions/update-account-action";
import { AccountForm } from "./AccountForm";
import { AccountReadOnlyView } from "./AccountReadOnlyView";

export interface AccountRowActionsProps {
  account: AccountDto;
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
  /** When given, the row's own content is the button that opens the account's read-only view (a row click); otherwise an Edit pen shows. */
  children?: ReactNode;
  /** Controlled mode: the parent opens and closes the dialog (straight on the edit form), and no trigger shows. */
  controlled?: { open: boolean; onClose: () => void };
}

// A click on an account row opens a read-only view; Edit is an explicit button there (the pen opens the form directly).
// Delete sits inside the edit form, and only for accounts that are not system accounts.
export function AccountRowActions({ account, accounts, companies, children, controlled }: AccountRowActionsProps) {
  const [openOwn, setOpenOwn] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const open = controlled ? controlled.open : openOwn;
  const editing = controlled ? true : editMode;
  const close = () => {
    setEditMode(false);
    if (controlled) controlled.onClose();
    else setOpenOwn(false);
  };
  const [archiveState, archiveAction, archiving] = useActionState(archiveAccountAction, null);
  return (
    <>
      {children ? (
        <button type="button" className="coa-head" aria-haspopup="dialog" title={"View " + account.code} onClick={() => setOpenOwn(true)}>
          {children}
        </button>
      ) : controlled ? null : (
        <Button
          size="sm"
          icon="pen"
          aria-label={"Edit " + account.code}
          title={"Edit " + account.code}
          onClick={() => {
            setEditMode(true);
            setOpenOwn(true);
          }}
        />
      )}
      <Dialog open={open} onClose={close} label={editing ? "Edit account" : "Account"}>
        <h2>{editing ? "Edit " + account.code : account.code + " · " + account.name}</h2>
        {editing ? (
          <>
            <AccountForm
              action={updateAccountAction}
              account={account}
              accounts={accounts}
              companies={companies}
              onDone={close}
              onCancel={close}
            />
            {account.isSystem ? null : (
              <form action={archiveAction} className="acts">
                <input type="hidden" name="accountId" value={account.id} />
                <Button size="sm" type="submit" variant="danger" disabled={archiving}>Delete this account</Button>
                <FormError state={archiveState} />
              </form>
            )}
          </>
        ) : (
          <AccountReadOnlyView account={account} accounts={accounts} onEdit={() => setEditMode(true)} onClose={close} />
        )}
      </Dialog>
    </>
  );
}

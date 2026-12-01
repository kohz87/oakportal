import { Button, KeyValue } from "@/components/ui";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { accountViewPairs } from "../_lib/account-view-pairs";

export interface AccountReadOnlyViewProps {
  account: AccountDto;
  accounts: readonly AccountDto[];
  onEdit: () => void;
  onClose: () => void;
}

// What a click on an account row shows: the account's facts, read only. Editing is the explicit Edit button.
export function AccountReadOnlyView({ account, accounts, onEdit, onClose }: AccountReadOnlyViewProps) {
  return (
    <>
      <KeyValue pairs={accountViewPairs(account, accounts)} />
      {account.isSystem ? <p className="foot-note">This is a system account. You can rename it or make it inactive; its code, type and parent stay as they are.</p> : null}
      <div className="acts end">
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" icon="pen" onClick={onEdit}>
          Edit
        </Button>
      </div>
    </>
  );
}

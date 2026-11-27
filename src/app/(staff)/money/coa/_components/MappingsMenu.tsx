"use client";

import Link from "next/link";
import { useState } from "react";
import { MoreMenu } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { AccountRowActions } from "./AccountRowActions";

export interface MappingsMenuProps {
  shown: boolean;
  /** The heading accounts, which have no edit pen in the list: each can be renamed from here. */
  headings: readonly AccountDto[];
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// The page head's More menu: the way to the accounting-system mappings card, which is off the default page, and the headings to rename.
export function MappingsMenu({ shown, headings, accounts, companies }: MappingsMenuProps) {
  const [renaming, setRenaming] = useState<AccountDto | null>(null);
  return (
    <>
      <MoreMenu label="More options">
        {(close) => (
          <>
            <Link href={shown ? "/money/coa" : "/money/coa?mappings=1"}>{shown ? "Hide accounting system mappings" : "Accounting system mappings"}</Link>
            {headings.map((heading) => (
              <button
                key={heading.id}
                type="button"
                onClick={() => {
                  close();
                  setRenaming(heading);
                }}
              >
                Rename heading {heading.code} · {heading.name}
              </button>
            ))}
          </>
        )}
      </MoreMenu>
      {renaming ? (
        <AccountRowActions
          key={renaming.id}
          account={renaming}
          accounts={accounts}
          companies={companies}
          controlled={{ open: true, onClose: () => setRenaming(null) }}
        />
      ) : null}
    </>
  );
}

"use client";

import { useState } from "react";
import { Icon, Pill } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { accountTypeTone } from "../_lib/account-type-tone";
import { flattenAccountTree } from "../_lib/flatten-account-tree";
import type { AccountTypeGroup } from "../_lib/group-accounts";
import { AccountRowActions } from "./AccountRowActions";

export interface AccountTreeProps {
  groups: readonly AccountTypeGroup[];
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// The chart as one expandable group per account type, with each account's sub-accounts indented under it.
export function AccountTree({ groups, accounts, companies }: AccountTreeProps) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  return (
    <div className="list">
      {groups.map((group) => {
        const open = !closed[group.type];
        return (
          <div key={group.type} className="coa-group">
            <button
              type="button"
              className="li coa-head"
              aria-expanded={open}
              onClick={() => setClosed((prev) => ({ ...prev, [group.type]: open }))}
            >
              <span className="coa-head-main">
                <Icon name={open ? "down" : "chevron"} size={15} />
                <span className="a">
                  <b>{group.label}</b>
                  <span>{group.count} accounts</span>
                </span>
              </span>
              <Pill tone={accountTypeTone(group.type)}>{group.label}</Pill>
            </button>
            {open
              ? flattenAccountTree(group.roots).map((node) => (
                  <div key={node.id} className={"li coa-node coa-depth-" + Math.min(node.depth, 6)}>
                    <span className="a">
                      <b>
                        {node.code} · {node.name}
                      </b>
                      <span>{node.isHeader ? "Heading" : "Posting account"}</span>
                    </span>
                    <span className="tools">
                      {node.isSystem ? <Pill tone="violet">System</Pill> : null}
                      <Pill tone={node.status === "ACTIVE" ? "green" : "grey"}>{node.status === "ACTIVE" ? "Active" : "Inactive"}</Pill>
                      <AccountRowActions account={node} accounts={accounts} companies={companies} />
                    </span>
                  </div>
                ))
              : null}
          </div>
        );
      })}
    </div>
  );
}

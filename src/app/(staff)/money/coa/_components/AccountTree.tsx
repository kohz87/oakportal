"use client";

import { useState } from "react";
import { EmptyState, Icon, Pill } from "@/components/ui";
import { accountTypeLabel } from "@/server/coa/account-type-label";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { accountTypeTone } from "../_lib/account-type-tone";
import type { AccountHeadingGroup } from "../_lib/group-accounts";
import { AccountRowActions } from "./AccountRowActions";

export interface AccountTreeProps {
  groups: readonly AccountHeadingGroup[];
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// The chart as the mockup's accordion: one row per heading account (type and System pills, "N accounts"), one open at a
// time (the first by default), with its accounts indented under it. A heading has its own edit pen, so renaming it needs no menu. A child row opens its edit dialog on click.
export function AccountTree({ groups, accounts, companies }: AccountTreeProps) {
  const [openId, setOpenId] = useState<string | null>(groups[0]?.root.id ?? null);
  if (groups.length === 0) return <EmptyState title="No accounts yet" description="Use Add account to start your chart of accounts." />;
  return (
    <div className="list">
      {groups.map(({ root, count, children }) => {
        const open = openId === root.id;
        return (
          <div key={root.id} className="coa-group">
            <div className="li boxed coa-row">
              <button
                type="button"
                className="coa-head"
                aria-expanded={open}
                onClick={() => setOpenId(open ? null : root.id)}
              >
                <Icon name={open ? "down" : "chevron"} size={15} />
                <span className="a">
                  <b title={root.code + " · " + root.name}>{root.code} · {root.name}</b>
                  <span>{count} accounts</span>
                </span>
              </button>
              <span className="pills">
                <Pill tone={accountTypeTone(root.accountType)}>{accountTypeLabel(root.accountType)}</Pill>
                {root.isSystem ? <Pill tone="violet">System</Pill> : null}
              </span>
              <AccountRowActions account={root} accounts={accounts} companies={companies} />
            </div>
            {open
              ? children.map((node) => (
                  <div key={node.id} className={"li boxed coa-row coa-node coa-depth-" + Math.min(node.depth - 1, 6)}>
                    <AccountRowActions account={node} accounts={accounts} companies={companies}>
                      <span className="a">
                        <b title={node.code + " · " + node.name}>{node.code} · {node.name}</b>
                        <span>{node.isHeader ? "Heading" : "Posting account"}</span>
                      </span>
                      <span className="pills">
                        <Pill tone={node.status === "ACTIVE" ? "green" : "grey"}>{node.status === "ACTIVE" ? "Active" : "Inactive"}</Pill>
                      </span>
                    </AccountRowActions>
                  </div>
                ))
              : null}
          </div>
        );
      })}
    </div>
  );
}

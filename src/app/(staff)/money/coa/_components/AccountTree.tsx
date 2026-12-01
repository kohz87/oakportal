"use client";

import { useEffect, useState, type ReactNode } from "react";
import { EmptyState, Icon, Pill } from "@/components/ui";
import { REVEAL_ROW_EVENT } from "@/components/ui/reveal-new-row";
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
  /** Open every group, so the matches of a search are all in view. */
  openAll?: boolean;
  /** The real number of accounts under each heading (by heading id), when the tree shows only the matches of a search. */
  totalCounts?: ReadonlyMap<string, number>;
  /** The words for an empty tree: a search that matched nothing, or a chart with no accounts yet. */
  emptyTitle?: string;
  emptyHint?: string;
  /** A button under the empty text, such as Clear search. */
  emptyAction?: ReactNode;
}

// The chart as the mockup's accordion: one row per heading account (type and System pills, "N accounts"), one open at a
// time (the first by default), with its accounts indented under it. A heading has its own edit pen, so renaming it needs no menu. A child row opens its edit dialog on click.
export function AccountTree({ groups, accounts, companies, openAll = false, totalCounts, emptyTitle = "No accounts yet", emptyHint = "Use Add account to start your chart of accounts.", emptyAction }: AccountTreeProps) {
  const [openId, setOpenId] = useState<string | null>(groups[0]?.root.id ?? null);
  // A new account is searched for by id (see revealNewRow); when it lands in a group that is closed, that group opens.
  useEffect(() => {
    const openHome = () => {
      const wanted = document.documentElement.dataset.revealRow;
      const home = wanted ? groups.find((group) => group.root.id === wanted || group.children.some((node) => node.id === wanted)) : undefined;
      if (home) setOpenId(home.root.id);
    };
    openHome();
    // The page may refresh before or after the search starts, so look again when it starts.
    document.addEventListener(REVEAL_ROW_EVENT, openHome);
    return () => document.removeEventListener(REVEAL_ROW_EVENT, openHome);
  }, [groups]);
  if (groups.length === 0) return <EmptyState title={emptyTitle} description={emptyHint} action={emptyAction} />;
  return (
    <div className="list">
      {groups.map(({ root, count, children }) => {
        const open = openAll || openId === root.id;
        // An account with nothing under it is a plain row, not a group with "0 accounts".
        const lone = children.length === 0;
        return (
          <div key={root.id} className="coa-group">
            <div className="li boxed coa-row" data-row-id={root.id}>
              {lone ? (
                <>
                  <AccountRowActions account={root} accounts={accounts} companies={companies}>
                    <span className="a">
                      <b title={root.code + " · " + root.name}>{root.code} · {root.name}</b>
                      <span>{root.isHeader ? "Heading" : "Posting account"}</span>
                    </span>
                  </AccountRowActions>
                  <span className="pills">
                <Pill tone={accountTypeTone(root.accountType)}>{accountTypeLabel(root.accountType)}</Pill>
                {root.isSystem ? <Pill tone="violet">System</Pill> : null}
              </span>
                </>
              ) : (
                <>
                  <button type="button" className="coa-head" aria-expanded={open} onClick={() => setOpenId(open ? null : root.id)}>
                    <Icon name={open ? "down" : "chevron"} size={15} />
                    <span className="a">
                      <b title={root.code + " · " + root.name}>{root.code} · {root.name}</b>
                      <span>{(totalCounts?.get(root.id) ?? count)} {(totalCounts?.get(root.id) ?? count) === 1 ? "account" : "accounts"}</span>
                    </span>
                  </button>
                  <span className="pills">
                <Pill tone={accountTypeTone(root.accountType)}>{accountTypeLabel(root.accountType)}</Pill>
                {root.isSystem ? <Pill tone="violet">System</Pill> : null}
              </span>
                  <AccountRowActions account={root} accounts={accounts} companies={companies} />
                </>
              )}
            </div>
            {open && !lone
              ? children.map((node) => (
                  <div key={node.id} data-row-id={node.id} className={"li boxed coa-row coa-node coa-depth-" + Math.min(node.depth - 1, 6)}>
                    <AccountRowActions account={node} accounts={accounts} companies={companies}>
                      <span className="a">
                        <b title={node.code + " · " + node.name}>{node.code} · {node.name}</b>
                        <span>{node.children.length > 0 ? "Parent account, " + node.children.length + (node.children.length === 1 ? " account under it" : " accounts under it") : node.isHeader ? "Heading" : "Posting account"}</span>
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

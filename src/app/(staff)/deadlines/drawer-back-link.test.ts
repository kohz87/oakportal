import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { DeadlineDrawerBody } from "./_components/DeadlineDrawerBody";
import Page from "./page";

// The page's imports reach the database client; nothing here may open it.
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1" }) }));
vi.mock("@/server/deadlines/count-overdue-deadlines", () => ({ countOverdueDeadlines: async () => 0 }));
vi.mock("@/server/deadlines/list-deadlines", () => ({ listDeadlines: async () => ({ rows: [], total: 0 }) }));
vi.mock("../_shared/load-company-choices", () => ({ loadCompanyChoices: async () => [] }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [] }));
vi.mock("../_shared/read-company-scope", () => ({ readCompanyScope: async () => undefined }));

// The props the page gives the drawer body, found in the tree it returns without rendering it.
const drawerProps = (node: ReactNode): { backHref: string } | null => {
  if (Array.isArray(node)) return node.map(drawerProps).find((found) => found !== null) ?? null;
  if (!isValidElement(node)) return null;
  const element = node as ReactElement<{ children?: ReactNode; backHref: string }>;
  return element.type === DeadlineDrawerBody ? element.props : drawerProps(element.props.children);
};

describe("the deadline drawer's way back", () => {
  it("returns to the same list with the drawer closed, since the deadline may be re-planned meanwhile", async () => {
    const tree = await Page({ searchParams: Promise.resolve({ view: "table", overdue: "1", deadline: "d1" }) });
    expect(drawerProps(tree)?.backHref).toBe("/deadlines?view=table&overdue=1");
  });
});

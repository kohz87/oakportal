import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { loadCompanyNames } from "./company-names";
import { fallbackIntakeTitle } from "./fallback-intake-title";
import type { IntakeListItem, IntakeListResult } from "./list-intake-items";
import { readIntakePage } from "./read-intake-page";
import { readLinkedAutomationName } from "./read-linked-automation-name";

// The inbox as the tool list_intake_items gives it to agents: the stored title, and only the resource where there is none ("Tasks change").
// The subject of an email, the title of a task and whom a proposal is about need other rights than intake:read, so they are not in it.
export async function listIntakeItemsForAgents(ctx: Ctx, input: unknown = {}): Promise<Omit<IntakeListResult, "items"> & { items: Omit<IntakeListItem, "about">[] }> {
  const { rows, ...page } = await readIntakePage(ctx, input);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  const items = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: maskIdText(row.title ?? fallbackIntakeTitle(row.resource)),
    sourceName: maskIdText(row.sourceName),
    linkedByAutomation: row.source === "AUTOMATION" ? null : readLinkedAutomationName(row.changes),
    createdAt: row.createdAt,
    resource: row.resource,
    companyName: row.companyId ? (names.get(row.companyId) ?? null) : null,
    fieldCount: row.fieldCount,
  }));
  return { ...page, items };
}

import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { aboutCompanyName } from "./agent-proposal/about-company-name";
import { loadProposalAbouts } from "./agent-proposal/load-proposal-abouts";
import { proposalHeading } from "./agent-proposal/proposal-heading";
import { loadCompanyNames } from "./company-names";
import type { IntakeKind } from "./intake-kind";
import { readIntakePage } from "./read-intake-page";
import { readLinkedAutomationName } from "./read-linked-automation-name";

export interface IntakeListItem {
  id: string;
  kind: IntakeKind;
  title: string;
  sourceName: string;
  // Set when an automation linked an item that came from elsewhere.
  linkedByAutomation: string | null;
  createdAt: Date;
  resource: string;
  companyName: string | null;
  // Whom an agent's proposal is about (its company, contact or team member), or why that cannot be shown. Null for the other sources.
  about: string | null;
  fieldCount: number;
}

export interface IntakeListResult {
  counts: Record<"ALL" | IntakeKind, number>;
  /** The items of the page (all of them when no limit is given). */
  items: IntakeListItem[];
  /** How many items the source filter leaves, over all pages. */
  total: number;
  /** The page that was read (a page past the end reads the last page). */
  page: number;
  /** True when more items are waiting than were read, so the counts are of the newest ones only. */
  capped: boolean;
}

// The intake inbox as a person reads it: one page of pending items with what each is and whom it is about (readIntakePage).
export async function listIntakeItems(ctx: Ctx, input: unknown = {}): Promise<IntakeListResult> {
  const { rows, ...page } = await readIntakePage(ctx, input);
  // An agent can name any record, so whom its proposal is about is read with the person's own rights, and only from there: the names read
  // for the other sources are not checked against them.
  const [agents, others] = [rows.filter((row) => row.kind === "AGENT"), rows.filter((row) => row.kind !== "AGENT")];
  const [names, abouts] = await Promise.all([loadCompanyNames(ctx, others.flatMap((row) => (row.companyId ? [row.companyId] : []))), loadProposalAbouts(ctx, agents)]);
  const items = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    // Titles and source names can carry a file name with an ID number in it: shown masked.
    title: proposalHeading(row),
    sourceName: maskIdText(row.sourceName),
    linkedByAutomation: row.source === "AUTOMATION" ? null : readLinkedAutomationName(row.changes),
    createdAt: row.createdAt,
    resource: row.resource,
    companyName: row.kind === "AGENT" ? aboutCompanyName(abouts.get(row.id)) : row.companyId ? (names.get(row.companyId) ?? null) : null,
    about: abouts.get(row.id)?.text ?? null,
    fieldCount: row.fieldCount,
  }));
  return { ...page, items };
}

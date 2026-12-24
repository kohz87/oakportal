import type { Ctx } from "@/lib/ctx/types";
import type { DescribableProposal } from "./describe-proposal";
import { loadRefParts } from "./load-ref-parts";
import { proposalAboutRef } from "./proposal-about-ref";
import type { ProposalLinePart } from "./proposal-line";

// Whom each of a page of agents' proposals is about, by proposal id, with one query for each kind of record.
export async function loadProposalAbouts(ctx: Ctx, rows: readonly (Omit<DescribableProposal, "title"> & { id: string })[]): Promise<Map<string, ProposalLinePart>> {
  const abouts = rows.map((row) => ({ id: row.id, about: proposalAboutRef(row) }));
  const partOf = await loadRefParts(ctx, abouts.flatMap(({ about }) => (about !== null && typeof about === "object" ? [about] : [])));
  return new Map(abouts.flatMap(({ id, about }) => (about === null ? [] : [[id, typeof about === "string" ? { text: about, href: null } : partOf(about)] as const])));
}

import type { Ctx } from "@/lib/ctx/types";
import { describeProposal, type DescribableProposal } from "./describe-proposal";
import { loadRefParts } from "./load-ref-parts";
import { proposalAboutRef } from "./proposal-about-ref";
import type { ProposalLine, ProposalLinePart } from "./proposal-line";
import type { ProposalRef } from "./ref-kind";

export interface ProposalView {
  heading: string;
  // Whom it is about, or null when it is about no one.
  about: ProposalLinePart | null;
  lines: ProposalLine[];
}

// One agent's proposal as a person reads it, with the names behind its ids.
export async function loadProposalView(
  ctx: Ctx,
  row: DescribableProposal,
  fields: readonly { currentValue?: unknown; incomingValue: unknown }[],
): Promise<ProposalView> {
  const { heading, lines } = describeProposal(row, fields);
  const about = proposalAboutRef(row);
  const isRef = (part: string | ProposalRef | null): part is ProposalRef => part !== null && typeof part === "object";
  const partOf = await loadRefParts(ctx, [...lines.flatMap((line) => line.parts), about].filter(isRef));
  const show = (part: string | ProposalRef): ProposalLinePart => (isRef(part) ? partOf(part) : { text: part, href: null });
  return { heading, about: about === null ? null : show(about), lines: lines.map((line) => ({ label: line.label, parts: line.parts.map(show) })) };
}

import { asRecord } from "../as-record";
import type { DescribableProposal } from "./describe-proposal";
import type { ProposalRef } from "./ref-kind";

// Whom an agent's proposal is about, for the line under its name: its company, else its contact, else the team member. An internal task
// says so in words. Null when it is about no one (a backup, a workspace setting).
export function proposalAboutRef(row: Omit<DescribableProposal, "title">): ProposalRef | string | null {
  const changes = asRecord(row.changes) ?? {};
  const id = (...values: unknown[]) => values.find((value): value is string => typeof value === "string" && value !== "");
  const company = id(row.companyId, changes.companyId);
  if (company) return { kind: "company", id: company };
  const contact = id(row.contactId, changes.masterContactId, changes.contactId);
  if (contact) return { kind: "contact", id: contact };
  const member = id(changes.userId);
  if (member) return { kind: "member", id: member };
  return changes.internal === true ? "Internal task, no company" : null;
}

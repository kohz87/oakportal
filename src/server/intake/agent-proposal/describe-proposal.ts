import { isIdNumberKey } from "@/lib/crypto/id-number/is-id-number-key";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { asRecord } from "../as-record";
import { summarizeFinancialChanges } from "../summarize-financial-changes";
import { isBlankValue } from "./is-blank-value";
import { isSaidAnotherWay } from "./is-said-another-way";
import { keyLook } from "./key-look";
import { proposalHeading } from "./proposal-heading";
import { PROPOSAL_KEYS } from "./proposal-keys";
import { proposalOp } from "./proposal-op";
import { saidPatchKeys } from "./said-patch-keys";
import { type DescribedLine, valueLines } from "./value-lines";

export interface DescribableProposal {
  title: string | null;
  resource: string;
  companyId: string | null;
  contactId: string | null;
  changes: unknown;
}

const ORDER = Object.keys(PROPOSAL_KEYS);

// An agent's proposal in plain words: what it is, and a row for each thing in its changes that neither the heading nor a field row says.
// Pure: records are left as {kind, id}, and showProposalLines puts their names in. What the changes hold that the app does not know
// still gets a row, because a person approves the whole.
export function describeProposal(
  row: DescribableProposal,
  fields: readonly { currentValue?: unknown; incomingValue: unknown }[],
): { heading: string; lines: DescribedLine[] } {
  const op = proposalOp(row.resource, row.changes);
  const heading = proposalHeading(row);
  const changes = asRecord(row.changes) ?? (isBlankValue(row.changes) ? {} : { details: row.changes });
  const said = { op, heading, fields };
  const lines = Object.entries(changes)
    .filter(([key, value]) => !isSaidAnotherWay(key, value, said))
    .flatMap(([key, value]) => {
      const patch = op === "financialUpdate" && key === "patch" ? asRecord(value) : null;
      if (!patch) return [[key, value] as const];
      // The reading's own rows give most of a correction: only the rest of it is left to show here.
      const given = saidPatchKeys(patch);
      const rest = Object.entries(patch).filter(([name]) => !given.has(name));
      return rest.length === 0 && given.size > 0 ? [] : [[key, Object.fromEntries(rest)] as const];
    })
    .flatMap(([key, value]) => valueLines(key, keyLook(op, key, changes), value, { op, underId: isIdNumberKey(key) }))
    .sort((a, b) => place(a) - place(b));

  const names = (kind: string, id: string) => lines.some((line) => line.parts.some((part) => typeof part === "object" && part.kind === kind && part.id === id));
  const linked: DescribedLine[] = [];
  // What "internal" does: it lets a task belong to no company, and nothing else (createTask).
  const internal = op === "createTask" && changes.internal === true && isBlankValue(changes.companyId);
  if (internal) linked.push({ key: "internal", label: "Company", parts: ["None, an internal task"] });
  // The record the item is linked to. A person can link another one than the agent named: then both show.
  if (row.companyId && !names("company", row.companyId)) {
    linked.push({ key: "linked.company", label: changes.companyId || internal ? "Linked to company" : "Company", parts: [{ kind: "company", id: row.companyId }] });
  }
  if (row.contactId && !names("contact", row.contactId)) linked.push({ key: "linked.contact", label: "Contact", parts: [{ kind: "contact", id: row.contactId }] });

  const reading = (maskIdJson(summarizeFinancialChanges(changes)) ?? []).map((line, index) => ({ key: "reading." + index, label: line.label, parts: [line.value] }));
  return { heading, lines: [...linked, ...reading, ...lines] };

  // Rows follow the order of the key table (stored JSON keeps none); what the app does not know comes last.
  function place(line: DescribedLine): number {
    const at = ORDER.indexOf(line.key.split(".")[0]!);
    return at < 0 ? ORDER.length : at;
  }
}

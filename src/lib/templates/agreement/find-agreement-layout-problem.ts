import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { COMPANY_LINE_TOKENS } from "./agreement-tokens";
import { findFeeRowsProblem } from "./find-fee-rows-problem";
import { isLayoutNode } from "./is-layout-node";
import { tokensInLayout } from "./tokens-in-layout";

const DAMAGED = "A part of the agreement's layout is not valid.";

// Why the layout of an agreement block cannot be printed, or null. It holds only what a table or a list of lines can, and only the places
// that are filled where they stand.
export function findAgreementLayoutProblem(prints: AgreementPrints): string | null {
  if (prints.part === "fees" && prints.rows) return findFeeRowsProblem(prints.rows, DAMAGED);
  if (prints.part === "services" && prints.model && !prints.model.lines.every((line) => isLayoutNode(line, ["paragraph"]))) return DAMAGED;
  if (prints.part === "companies" && prints.lines) {
    if (!prints.lines.every((line) => isLayoutNode(line))) return DAMAGED;
    const tokens = prints.lines.flatMap(tokensInLayout);
    if (!tokens.includes("agreementCompany.name") || tokens.some((token) => !(COMPANY_LINE_TOKENS as readonly string[]).includes(token))) return "The list of companies must show each company's name.";
  }
  return null;
}

import type { FeeRow } from "@/lib/templates/sections/agreement-attrs-schema";
import { FEE_ROW_TOKENS } from "./agreement-tokens";
import { chargeLines } from "./charge-lines";
import { isLayoutNode } from "./is-layout-node";
import { tokensInLayout } from "./tokens-in-layout";

const PLACES = "The fee table is not set up right: the company, its services and their charges must follow one another, each in rows of its own.";

// Why these rows cannot be printed as a fee table, or null. damaged is what to say of a row that is no table row at all.
export function findFeeRowsProblem(rows: readonly FeeRow[], damaged: string): string | null {
  if (!rows.every(({ row }) => isLayoutNode(row, ["tableRow"]) && (row.content?.length ?? 0) > 0)) return damaged;
  if (rows.some(({ part, row }) => tokensInLayout(row).some((token) => !(FEE_ROW_TOKENS[part] as readonly string[]).includes(token)))) return PLACES;
  // Written as one letter per row, the rows must read: once, then one company with one service with its charges, then once.
  const order = rows.map(({ part }) => (part === "once" ? "o" : part === "company" ? "c" : part === "service" ? "s" : "h")).join("");
  if (!/^o*c*(?:s+h*s*|h+s*)c*o*$/.test(order)) return PLACES;
  // Charges print in rows of their own, or as lines inside the service's row: never both, and never two on one line.
  const charges = chargeLines(rows.filter(({ part }) => part === "service").map(({ row }) => row));
  if (order.includes("h") ? charges.found > 0 : charges.found !== charges.lines) return PLACES;
  return null;
}

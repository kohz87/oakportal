import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { tokensInLayout } from "./tokens-in-layout";

// The lines inside a service's rows that print once per charge: the one with the charge and the one with its amount. found counts the places,
// lines the lines standing straight in a cell that hold exactly one of them; the two differ when a charge cannot be printed line by line.
export function chargeLines(rows: readonly TiptapNode[]): { found: number; lines: number; description: TiptapNode | null; amount: TiptapNode | null } {
  const paragraphs = rows.flatMap((row) => (row.content ?? []).flatMap((cell) => cell.content ?? []));
  const holding = (token: string) => paragraphs.filter((one) => one.type === "paragraph" && tokensInLayout(one).includes(token));
  const [descriptions, amounts] = [holding("fee.chargeDescription"), holding("fee.chargeAmount")];
  const both = descriptions.some((one) => amounts.includes(one));
  return {
    found: rows.flatMap(tokensInLayout).filter((token) => token === "fee.chargeDescription" || token === "fee.chargeAmount").length,
    lines: both ? 0 : Math.min(1, descriptions.length) + Math.min(1, amounts.length),
    description: descriptions[0] ?? null,
    amount: amounts[0] ?? null,
  };
}

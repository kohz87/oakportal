import { MAX_NUMBER_LEVEL, NUMBER_STEP_PT } from "@/lib/templates/numbering/number-styles";

export type KeptStyle = { newPage: boolean; indentPt: number; hanging: boolean };

// The page break and number indent of a block in a made document, from its style attribute. Any other margin (pasted text) counts as none, because
// the server's cleaner would drop it.
export function readKeptStyle(style: string | null): KeptStyle {
  const value = (name: string) => new RegExp("(?:^|;)\\s*" + name + ":\\s*([^;]+)", "i").exec(style ?? "")?.[1]?.trim();
  const indentPt = Number(/^(\d+)pt$/.exec(value("margin-left") ?? "")?.[1] ?? 0);
  const fits = indentPt % NUMBER_STEP_PT === 0 && indentPt <= NUMBER_STEP_PT * MAX_NUMBER_LEVEL;
  return { newPage: value("break-before") === "page", indentPt: fits ? indentPt : 0, hanging: value("text-indent") === "-" + NUMBER_STEP_PT + "pt" };
}

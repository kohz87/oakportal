import type { SsicOption } from "./use-ssic-search";

export type SsicKeyDecision =
  | { step: "none"; prevent: false }
  | { step: "choose"; prevent: boolean; option: SsicOption }
  | { step: "leave" | "escape"; prevent: true };

// What Enter, Tab and Escape do in the SSIC box. In an open list Enter never saves the page: it picks the highlighted code, or
// applies the leave rule to what is typed. Tab takes the highlighted code (and moves on); with none highlighted the box's own
// leave rule runs as focus goes. Escape closes and puts back the kept code. Nothing happens while the list is closed.
export function decideSsicKey(key: string, state: { open: boolean; active: number; options: readonly SsicOption[] }): SsicKeyDecision {
  if (!state.open) return { step: "none", prevent: false };
  const highlighted = state.options[state.active];
  if (key === "Enter") return highlighted ? { step: "choose", prevent: true, option: highlighted } : { step: "leave", prevent: true };
  if (key === "Tab" && highlighted) return { step: "choose", prevent: false, option: highlighted };
  if (key === "Escape") return { step: "escape", prevent: true };
  return { step: "none", prevent: false };
}

import { asRecord } from "./as-record";

// The changes keys that name the automation step which set each link of an item.
export const LINK_MARKERS = { contact: "linkedContactByAutomation", company: "linkedCompanyByAutomation" } as const;

// The effect key of the automation step that set this link of an intake item (or made the item with it). Null when no step did.
export function readLinkMarker(changes: unknown, side: keyof typeof LINK_MARKERS): string | null {
  const marker = asRecord(changes)?.[LINK_MARKERS[side]];
  return typeof marker === "string" ? marker : null;
}

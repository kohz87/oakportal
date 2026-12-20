import { isObjectRecord } from "./is-object-record";

// A slot that holds an ID number already kept on the draft: { masked, encrypted }. It is never an ID in clear.
export function isStoredIdSlot(slot: unknown): slot is { masked?: string; encrypted: string } {
  return isObjectRecord(slot) && typeof slot.encrypted === "string";
}

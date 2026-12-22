import { AGREEMENT_SLOTS } from "./is-structure-tag";

// True for a control that stands for a whole list: the numbered resolutions, or an agreement's services, fees or companies.
export function isSlotTag(tag: string): boolean {
  return tag === "resolution.items" || AGREEMENT_SLOTS.has(tag);
}

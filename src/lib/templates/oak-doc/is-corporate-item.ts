import type { OakDocItem } from "./oak-doc-types";

// True for a listed person that is a company (any of the "….isCorporate" values says Yes).
export function isCorporateItem(item: OakDocItem | undefined): boolean {
  return Object.entries(item?.values ?? {}).some(([field, value]) => field.endsWith(".isCorporate") && value === "Yes");
}

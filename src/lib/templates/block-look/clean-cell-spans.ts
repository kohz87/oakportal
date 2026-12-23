import { spanAttr } from "../span-attr";
import { LOOK_PROPERTY } from "./look-style";

// How far a cell reaches over columns and rows, kept only for a cell with a look of its own: pages from before there were looks never kept it, and print as they did.
export function cleanCellSpans(tag: string, { colspan, rowspan, ...rest }: Record<string, string>): Record<string, string> {
  if ((tag !== "td" && tag !== "th") || !rest.style?.includes(LOOK_PROPERTY)) return rest;
  return { ...rest, ...(colspan && spanAttr("colspan", Number(colspan)) ? { colspan } : {}), ...(rowspan && spanAttr("rowspan", Number(rowspan)) ? { rowspan } : {}) };
}

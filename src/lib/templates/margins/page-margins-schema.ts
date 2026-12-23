import { z } from "zod";

// The page margins a template can have of its own, in millimetres to a hundredth, kept on the top node of its editor JSON (attrs.margins) and copied to the documents made from
// it. Without them its pages have the margins of the workspace.
export const MOST_MARGIN_MM = 100;
const side = z.number().min(0).max(MOST_MARGIN_MM).refine((value) => value === Math.round(value * 100) / 100);

export const ownMarginsSchema = z.strictObject({ top: side, right: side, bottom: side, left: side });

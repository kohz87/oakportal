import { z } from "zod";
import { CELL_ALIGNS, LINE_KINDS, LINE_SIZES, LINE_STYLES, type BlockLook, type CellLook, type ParagraphLook, type TableLook } from "./block-look-types";
import { pointsSchema } from "./points-schema";
import { roundPoints } from "./round-points";

// What a look may hold when it is saved: lengths within limits, in the steps Word stores (a twentieth of a point), and lines of the lists. Nothing else passes, so no CSS
// of a browser's ever reaches a page.
const lineShape = { style: z.enum(LINE_STYLES), size: z.literal(LINE_SIZES) };
const drawnLine = z.strictObject(lineShape);
const paragraphLine = z.strictObject({ ...lineShape, gap: pointsSchema(0, 31) });
const lineHeight = z
  .strictObject({ kind: z.enum(LINE_KINDS), value: z.number().min(0.5).max(200) })
  .refine(({ kind, value }) => (kind === "times" ? value <= 8 && value === Math.round(value * 100) / 100 : value === roundPoints(value)));

export const paragraphLookSchema: z.ZodType<ParagraphLook> = z.strictObject({
  before: pointsSchema(0, 400).optional(),
  after: pointsSchema(0, 400).optional(),
  line: lineHeight.optional(),
  left: pointsSchema(-100, 500).optional(),
  right: pointsSchema(-100, 500).optional(),
  first: pointsSchema(-300, 300).optional(),
  over: paragraphLine.optional(),
  under: paragraphLine.optional(),
});
export const tableLookSchema: z.ZodType<TableLook> = z.strictObject({ left: pointsSchema(-100, 500), width: pointsSchema(10, 1200).optional(), seam: z.literal(LINE_SIZES).optional() });

const line = drawnLine.nullable();
const room = pointsSchema(0, 100);
export const cellLookSchema: z.ZodType<CellLook> = z.strictObject({
  lines: z.strictObject({ top: line, right: line, bottom: line, left: line }),
  padding: z.strictObject({ top: room, right: room, bottom: room, left: room }),
  align: z.enum(CELL_ALIGNS),
  width: pointsSchema(1, 1200).optional(),
  height: pointsSchema(1, 1200).optional(),
});

export const BLOCK_LOOK_SCHEMAS: { [K in BlockLook["kind"]]: z.ZodType<Extract<BlockLook, { kind: K }>["look"]> } = { paragraph: paragraphLookSchema, table: tableLookSchema, cell: cellLookSchema };

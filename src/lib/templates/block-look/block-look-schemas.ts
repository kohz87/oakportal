import { z } from "zod";
import { CELL_ALIGNS, LINE_KINDS, LINE_SIZES, LINE_STYLES, LIST_BRACKETS, LIST_MARKS, LIST_NUMBERS, PAGE_HOLDS, type BlockLook, type CellLook, type ListForm, type ListLook, type ListMark, type ParagraphLook, type TableLook, type TabLook } from "./block-look-types";
import { pointsSchema } from "./points-schema";
import { roundPoints } from "./round-points";
import { MOST_STOPS, STOP_LIMITS } from "./tab-stop-limits";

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
  tabs: z.array(pointsSchema(STOP_LIMITS.least, STOP_LIMITS.most)).min(1).max(MOST_STOPS).refine((stops) => stops.every((stop, index) => index === 0 || stop > stops[index - 1]!)).optional(),
  room: z.literal(true).optional(),
  pages: z.array(z.enum(PAGE_HOLDS)).min(1).max(3).refine((names) => new Set(names).size === names.length).optional(),
  meets: z
    .strictObject({ style: z.int().min(1).max(2 ** 31), alike: z.literal(true).optional(), lines: z.int().min(0).max(2 ** 31), between: paragraphLine.optional(), adds: z.strictObject({ before: pointsSchema(0, 400), after: pointsSchema(0, 400) }).optional() })
    .optional(),
});
const listForm = z
  .strictObject({ numbers: z.enum(LIST_NUMBERS), around: z.enum(Object.keys(LIST_BRACKETS) as [ListForm["around"], ...ListForm["around"][]]) })
  // The usual form is no form of its own.
  .refine(({ numbers, around }) => numbers !== "decimal" || around !== "stop");
export const listLookSchema: z.ZodType<ListLook> = z
  .strictObject({ after: pointsSchema(0, 400).optional(), left: pointsSchema(-100, 500).optional(), hang: pointsSchema(0, 300).optional(), mark: z.enum(Object.keys(LIST_MARKS) as [ListMark, ...ListMark[]]).optional(), form: listForm.optional() })
  .refine(({ left, hang, mark, form }) => (left === undefined ? hang === undefined && mark === undefined && form === undefined : hang !== undefined));
export const tableLookSchema: z.ZodType<TableLook> = z.strictObject({ left: pointsSchema(-100, 500), width: pointsSchema(10, 1200).optional(), seam: z.literal(LINE_SIZES).optional(), cut: z.int().min(1).max(9999).optional() });

const line = drawnLine.nullable();
const room = pointsSchema(0, 100);
export const cellLookSchema: z.ZodType<CellLook> = z.strictObject({
  lines: z.strictObject({ top: line, right: line, bottom: line, left: line }),
  padding: z.strictObject({ top: room, right: room, bottom: room, left: room }),
  align: z.enum(CELL_ALIGNS),
  width: pointsSchema(1, 1200).optional(),
  height: pointsSchema(1, 1200).optional(),
  whole: z.literal(true).optional(),
  exact: z.literal(true).optional(),
  edge: z.strictObject({ top: line, bottom: line }).optional(),
});
export const tabLookSchema: z.ZodType<TabLook> = z.strictObject({});

export const BLOCK_LOOK_SCHEMAS: { [K in BlockLook["kind"]]: z.ZodType<Extract<BlockLook, { kind: K }>["look"]> } = { paragraph: paragraphLookSchema, list: listLookSchema, tab: tabLookSchema, table: tableLookSchema, cell: cellLookSchema };

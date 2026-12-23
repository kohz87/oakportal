import { isRecord } from "@/lib/db/is-record";
import { fieldLookSchema } from "@/lib/templates/field-look/field-look-schema";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { BLOCK_LOOK_KINDS } from "./block-look-kinds";
import { BLOCK_LOOK_SCHEMAS } from "./block-look-schemas";

const BLOCK = "The spacing or a line of a paragraph or table is not one Oakportal has. Set it again.";
const FIELD = "A field prints in a way Oakportal does not have. Choose it again.";

// Why the looks on one node of editor JSON cannot be saved, or null: the spacing and lines of a paragraph, table or cell, and how a field prints. Only what the lists and limits
// allow is stored.
export function findLookProblem({ type, attrs, marks }: Record<string, unknown>): string | null {
  const look = isRecord(attrs) ? attrs.look : null;
  if (look != null && typeof type === "string" && Object.hasOwn(BLOCK_LOOK_KINDS, type) && !BLOCK_LOOK_SCHEMAS[BLOCK_LOOK_KINDS[type]!].safeParse(look).success) return BLOCK;
  const isBad = (mark: unknown) => isRecord(mark) && mark.type === FIELD_LOOK && !fieldLookSchema.safeParse(mark.attrs).success;
  return Array.isArray(marks) && marks.some(isBad) ? FIELD : null;
}

import { Prisma } from "@/generated/prisma/client";
import { ALLOWED_ENTITY_TYPES, DEAD_STATUS_WORDS } from "./name-check-rules";

// The database half of isRegisterRowKept: only local and foreign companies that are not dead. Run in the query so the row limit is
// spent on rows that can block a name. Mirrors the JavaScript rule (trimmed, lower case); a test keeps the two lists equal.
export const REGISTER_RULE_SQL = Prisma.sql`lower(btrim("entityType")) = ANY(${[...ALLOWED_ENTITY_TYPES]}::text[])
  AND btrim("entityStatus") <> '' AND lower(btrim("entityStatus")) <> 'na'
  AND lower("entityStatus") !~ ${DEAD_STATUS_WORDS.join("|")}`;

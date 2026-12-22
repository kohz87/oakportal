import { Prisma } from "@/generated/prisma/client";
import { REGISTER_UPPER_NAME_SQL } from "./register-upper-name-sql";

// The register name as one run of capitals and digits, the way the pattern expects it: S'PORE read as SINGAPORE, "&" read as AND,
// apostrophes dropped, every other mark removed, then SINGAPORE removed. The same steps the matcher takes, in SQL.
export const REGISTER_NAME_KEY_SQL = Prisma.sql`replace(regexp_replace(replace(replace(replace(regexp_replace(${REGISTER_UPPER_NAME_SQL}, '\\mS\\s*[''’]\\s*PORE\\M', 'SINGAPORE', 'g'), '&', ' AND '), '''', ''), '’', ''), '[^A-Z0-9]', '', 'g'), 'SINGAPORE', '')`;

import { Prisma } from "@/generated/prisma/client";
import { ACCENTED_LETTERS, PLAIN_LETTERS } from "./register-accent-letters";

// The register name in capitals with accents turned into plain letters (É read as E, as the matcher does). The accents are turned
// before the capitals are made, so it does not depend on the database's language settings.
export const REGISTER_UPPER_NAME_SQL = Prisma.sql`upper(translate("entityName", ${ACCENTED_LETTERS}, ${PLAIN_LETTERS}))`;

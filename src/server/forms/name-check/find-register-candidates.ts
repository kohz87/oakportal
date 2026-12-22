import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { Prisma } from "@/generated/prisma/client";
import { buildRegisterPattern } from "./build-register-pattern";
import { getRegisterBlockedFirstChars } from "./get-register-blocked-first-chars";
import { getRegisterStartPattern } from "./get-register-start-pattern";
import { CANDIDATE_QUERY_TIMEOUT_MS, CANDIDATE_ROW_LIMIT } from "./name-check-rules";
import { REGISTER_NAME_KEY_SQL } from "./register-name-key-sql";
import { REGISTER_RULE_SQL } from "./register-rule-sql";

export interface RegisterCandidate {
  uen: string;
  entityName: string;
  entityStatus: string;
  entityType: string;
}

export interface RegisterCandidates {
  rows: RegisterCandidate[];
  /** True when more rows matched than were read, so a name with no match may still be taken. */
  truncated: boolean;
}

// The register rows that could match the name, in one query on this workspace's copy: rows that pass the register rule and whose
// joined name is the typed name's key, in any plural or similar form, followed only by ignored endings (see buildRegisterPattern).
// A cheap test (on the name in capitals) on the first two letters runs first (the CASE fixes the order), so the register rule and the dear key are only worked out
// for rows that could match.
// The workspace is filtered here because this is raw SQL. One row more than the limit is read so that a full read is noticed. The
// sort is on an expression on purpose: sorting on the plain column makes the database walk the name index and fetch every row of a
// full register one by one (1 to 3 s and time-outs, against 0.3 s for a plain scan). The
// statement timeout is set inside the transaction (set_config with is_local), so the database stops the query itself; it is the
// given time, at most CANDIDATE_QUERY_TIMEOUT_MS. The ctx is the form's: it holds no ACRA permission, so this never checks one.
export async function findRegisterCandidates(ctx: Ctx, name: string, timeoutMs: number = CANDIDATE_QUERY_TIMEOUT_MS): Promise<RegisterCandidates> {
  const pattern = buildRegisterPattern(name);
  const start = getRegisterStartPattern(name);
  const blocked = getRegisterBlockedFirstChars(name);
  if (!pattern || !start || !blocked) return { rows: [], truncated: false };
  const limit = Math.max(1, Math.min(Math.floor(timeoutMs), CANDIDATE_QUERY_TIMEOUT_MS));
  const found = await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('statement_timeout', ${String(limit)}, true)`;
    return tx.$queryRaw<RegisterCandidate[]>(Prisma.sql`
      SELECT "uen", "entityName", "entityStatus", "entityType" FROM "AcraEntity"
      WHERE "workspaceId" = ${ctx.workspaceId}
        AND CASE WHEN strpos(${blocked}, left("entityName", 1)) = 0 AND upper("entityName") ~ ${start}
          THEN ${REGISTER_RULE_SQL} AND ${REGISTER_NAME_KEY_SQL} ~ ${pattern} ELSE false END
      ORDER BY "entityName" || '', "uen" LIMIT ${CANDIDATE_ROW_LIMIT + 1}`);
  });
  return { rows: found.slice(0, CANDIDATE_ROW_LIMIT), truncated: found.length > CANDIDATE_ROW_LIMIT };
}

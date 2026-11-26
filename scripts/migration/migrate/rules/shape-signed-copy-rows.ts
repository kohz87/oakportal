import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";
import { SOURCE_ESIGNING } from "../source-map/source-esigning";

// R16: envelope documents that have a signed PDF copy but no SIGNED_DOCUMENT artifact of their own in Oakcloud. Each gets
// one derived artifact row (the issued-artifact spec copies the ones Oakcloud already has).
export async function shapeSignedCopyRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const a = SOURCE_ESIGNING.EsigningIssuedArtifact;
  const e = SOURCE_ESIGNING.EsigningEnvelope;
  const have = await ctx.source.query<{ documentId: string | null }>(
    `SELECT "${a.cols.documentId}" AS "documentId" FROM "${a.table}" WHERE "${a.cols.tenantId}" = $1 AND "${a.cols.kind}" = 'SIGNED_DOCUMENT'`,
    [ctx.sourceTenantId],
  );
  const versions = await ctx.source.query<{ id: string; version: number | null }>(
    `SELECT "${e.cols.id}" AS id, "${e.cols.currentArtifactVersion}" AS version FROM "${e.table}" WHERE "${e.cols.tenantId}" = $1`,
    [ctx.sourceTenantId],
  );
  const covered = new Set(have.map((r) => r.documentId));
  const versionOf = new Map(versions.map((r) => [r.id, r.version ?? 1]));
  return rows
    .filter((row) => typeof row.signedStoragePath === "string" && row.signedStoragePath !== "" && !covered.has(String(row.id)))
    .map((row) => ({ ...row, _version: versionOf.get(String(row.envelopeId)) ?? 1 }));
}

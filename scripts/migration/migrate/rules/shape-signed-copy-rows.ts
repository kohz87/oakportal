import type { MigrationContext } from "../context/types";
import type { SourceRow } from "../engine/types";
import { SOURCE_ESIGNING } from "../source-map/source-esigning";

// R16: envelope documents that have a signed PDF copy but no SIGNED_DOCUMENT artifact of their own in Oakcloud. Each gets
// one derived artifact row (the issued-artifact spec copies the ones Oakcloud already has).
export async function shapeSignedCopyRows(rows: SourceRow[], ctx: MigrationContext): Promise<SourceRow[]> {
  const a = SOURCE_ESIGNING.EsigningIssuedArtifact;
  const e = SOURCE_ESIGNING.EsigningEnvelope;
  const have = await ctx.source.readTable({
    table: a.table,
    columns: [a.cols.documentId],
    tenant: { column: a.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
    equals: { [a.cols.kind]: "SIGNED_DOCUMENT" },
  });
  const versions = await ctx.source.readTable({
    table: e.table,
    columns: [e.cols.id, e.cols.currentArtifactVersion],
    tenant: { column: e.cols.tenantId, tenantId: ctx.sourceTenantId, orNull: false },
  });
  const covered = new Set(have.map((r) => r[a.cols.documentId]));
  const versionOf = new Map(versions.map((r) => [String(r[e.cols.id]), Number(r[e.cols.currentArtifactVersion] ?? 1)]));
  return rows
    .filter((row) => typeof row.signedStoragePath === "string" && row.signedStoragePath !== "" && !covered.has(String(row.id)))
    .map((row) => ({ ...row, _version: versionOf.get(String(row.envelopeId)) ?? 1 }));
}

import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";

// What the database itself enforces, read from the catalog of the test database. A rule listed here cannot be broken by any code path,
// because the database refuses the write.
type Row = Record<string, string>;
const query = <T extends Row>(sql: string) => db.$queryRawUnsafe<T[]>(sql);

const UNIQUE_KEYS = [
  "AgentToken:tokenHash",
  "AutomationEvent:workspaceId,eventKey",
  "AutomationRun:eventId,automationId",
  "AutomationStepRun:runId,position",
  "AutomationStepRun:workspaceId,effectKey",
  "ClientRequest:publicTokenHash",
  "Company:workspaceId,uen",
  "CompanyDirectorFee:workspaceId,companyId,financialYearEnd",
  "Contact:workspaceId,identificationType,idNumberHash",
  "DocumentTemplateVersion:workspaceId,templateId,version",
  "EsigningEnvelope:certificateId",
  "EsigningEnvelopeRecipient:accessTokenHash",
  "EsigningEnvelopeRecipient:envelopeId,email,type",
  "ExchangeRate:workspaceId,sourceCurrency,targetCurrency,rateDate,rateType",
  "Form:publicId",
  "Form:workspaceId,slug",
  "GeneratedDocumentVersion:workspaceId,documentId,number",
  "Membership:userId,workspaceId",
  "Role:workspaceId,name",
  "RolePermission:roleId,resource,action",
  "TemplatePartialVersion:workspaceId,partialId,version",
  "User:email",
  "Workspace:slug",
];

describe("database constraints", () => {
  it("holds the unique keys the code relies on", async () => {
    const rows = await query(`select c.relname as t, string_agg(a.attname, ',' order by k.ord) as cols
      from pg_index i join pg_class c on c.oid = i.indrelid join pg_namespace n on n.oid = c.relnamespace
      cross join lateral unnest(i.indkey) with ordinality as k(attnum, ord)
      join pg_attribute a on a.attrelid = c.oid and a.attnum = k.attnum
      where n.nspname = 'public' and i.indisunique and not i.indisprimary group by c.relname, i.indexrelid`);
    const found = new Set(rows.map((r) => r.t + ":" + r.cols));
    for (const key of UNIQUE_KEYS) expect(found.has(key), key).toBe(true);
  });

  it("every table with a required workspaceId has an index that starts with it", async () => {
    const rows = await query(`select c.table_name as t from information_schema.columns c
      where c.table_schema = 'public' and c.column_name = 'workspaceId' and c.is_nullable = 'NO'
      and not exists (select 1 from pg_index i join pg_class r on r.oid = i.indrelid
        join pg_attribute a on a.attrelid = r.oid and a.attnum = i.indkey[0]
        where r.relname = c.table_name and a.attname = 'workspaceId')`);
    expect(rows.map((r) => r.t)).toEqual([]);
  });

  it("deleting a workspace is refused while it has rows, except for the one table that follows it", async () => {
    const rows = await query(`select r.relname as t, c.confdeltype::text as d from pg_constraint c
      join pg_class r on r.oid = c.conrelid where c.contype = 'f' and c.confrelid = '"Workspace"'::regclass and c.confdeltype <> 'r'`);
    expect(rows.map((r) => r.t + ":" + r.d)).toEqual(["ScoreManualChoice:c"]);
  });

  it("stores no money in a floating point or money column; the only float columns are scores, confidences and page positions", async () => {
    const rows = await query(`select table_name || '.' || column_name as c from information_schema.columns
      where table_schema = 'public' and data_type in ('double precision', 'real', 'money') order by 1`);
    expect(rows.map((r) => r.c)).toEqual([
      "DocumentExtraction.confidence",
      "EsigningDocumentFieldDefinition.heightPercent",
      "EsigningDocumentFieldDefinition.widthPercent",
      "EsigningDocumentFieldDefinition.xPercent",
      "EsigningDocumentFieldDefinition.yPercent",
      "ProcessingDocument.duplicateScore",
    ].sort());
  });

  it("an envelope document names exactly one source (check constraint)", async () => {
    const rows = await query(`select pg_get_constraintdef(oid) as d from pg_constraint where conname = 'EsigningEnvelopeDocument_one_source_check'`);
    expect(rows[0]?.d).toContain("num_nonnulls");
  });

  it("a filing names exactly one source, and a generated-document filing always has its revision and PDF (check constraint)", async () => {
    const rows = await query(`select pg_get_constraintdef(oid) as d from pg_constraint where conname = 'EsigningSharePointFiling_one_source_check'`);
    expect(rows[0]?.d).toContain("generatedRevision");
    expect(rows[0]?.d).toContain("sourceStoredFileId");
  });

  it("the only check constraints in the database are those two, so every other rule is in code (see docs/INVARIANTS.md)", async () => {
    const rows = await query(`select conname as n from pg_constraint where contype = 'c' and connamespace = 'public'::regnamespace`);
    expect(rows.map((r) => r.n)).toEqual(["EsigningEnvelopeDocument_one_source_check", "EsigningSharePointFiling_one_source_check"]);
  });
});

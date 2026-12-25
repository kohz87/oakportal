import "./load-test-env";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertOakportalDatabaseUrl } from "@/lib/db/assert-oakportal-db";
import { chromePath } from "@/lib/pdf/chrome-path";

// prisma/seed.ts as a person runs it, on an empty database of its own that is dropped at the end. It prints PDFs, so it needs Chrome.
describe.skipIf(!existsSync(chromePath()))("the whole seed", () => {
  const name = "oakportal_test_seed_" + randomUUID().slice(0, 8);
  const own = new URL(process.env.TEST_DATABASE_URL!);
  own.pathname = "/" + name;
  let storage = "";

  const query = async (sql: string, url = process.env.TEST_DATABASE_URL!) => {
    const client = new Client(assertOakportalDatabaseUrl(url, "TEST_DATABASE_URL"));
    await client.connect();
    try {
      return (await client.query(sql)).rows as Record<string, string>[];
    } finally {
      await client.end();
    }
  };
  const run = (...args: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, args, {
      encoding: "utf8",
      env: { ...process.env, DATABASE_URL: own.href, SEED_PASSWORD: "Made-up-seed-1", STORAGE_PATH: storage, MAIL_MODE: "outbox", ENCRYPTION_KEY: "ab".repeat(32) },
    });
    // Never the address, which holds the password.
    return { status, said: (stdout + stderr).replace(/postgres(ql)?:\S+/g, "<address>") };
  };

  beforeAll(async () => {
    storage = await mkdtemp(join(tmpdir(), "oakportal-whole-seed-"));
    await query('CREATE DATABASE "' + name + '"');
    const made = run("node_modules/prisma/build/index.js", "migrate", "deploy");
    if (made.status !== 0) throw new Error(made.said.slice(-2000));
  }, 120_000);
  afterAll(async () => {
    await query('DROP DATABASE IF EXISTS "' + name + '" WITH (FORCE)');
    await rm(storage, { recursive: true, force: true });
  });

  it("runs to its end on an empty database, with every document filled in, and a second run adds nothing", async () => {
    const counted = async () =>
      (await query('SELECT (SELECT count(*) FROM "GeneratedDocument") AS documents, (SELECT count(*) FROM "GeneratedDocument" WHERE status = \'FINALIZED\') AS finalised, (SELECT count(*) FROM "GeneratedDocument" WHERE content LIKE \'%class="tpl-missing"%\') AS blank, (SELECT count(*) FROM "EsigningEnvelope") AS envelopes', own.href))[0];
    const first = run("node_modules/tsx/dist/cli.mjs", "prisma/seed.ts");
    expect(first.said).not.toContain("Seed failed");
    expect(first.said).toContain("permissions in demo:");
    expect(first.status).toBe(0);
    // One notice is left a draft on purpose.
    expect(await counted()).toEqual({ documents: "9", finalised: "8", blank: "0", envelopes: "4" });
    // The resolution is signed by the company's own directors, each in the signature block of their own.
    const boxes = await query('SELECT o.name, f.type, f."anchorKey" IS NOT NULL AS "onBlock" FROM "EsigningDocumentFieldDefinition" f JOIN "EsigningEnvelopeRecipient" r ON r.id = f."recipientId" JOIN "EsigningEnvelope" e ON e.id = f."envelopeId" JOIN "CompanyOfficer" o ON o.id = r."officerId" AND o."companyId" = e."companyId" WHERE e.title LIKE \'Directors%\' AND f.type = \'SIGNATURE\' ORDER BY o.name', own.href);
    expect(boxes).toEqual([{ name: "Ahmad Rahman", type: "SIGNATURE", onBlock: true }, { name: "Joyce Lee", type: "SIGNATURE", onBlock: true }]);
    expect(run("node_modules/tsx/dist/cli.mjs", "prisma/seed.ts").status).toBe(0);
    expect(await counted()).toEqual({ documents: "9", finalised: "8", blank: "0", envelopes: "4" });
  }, 300_000);
});

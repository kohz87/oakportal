// assertDemoDatabase with a fake client: the database name and the two seed workspaces are the only things it reads.
import { describe, expect, it } from "vitest";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { assertDemoDatabase } from "../../prisma/seed-data/forms/assert-demo-database";

const BOTH_WORKSPACES = [
  { slug: "oaktree", name: "Oaktree Solutions" },
  { slug: "demo", name: "Oaktree Demo" },
];

function fakeDb(databaseName: string, workspaces: { slug: string; name: string }[]): PrismaClient {
  return {
    $queryRaw: async () => [{ name: databaseName }],
    workspace: { findMany: async () => workspaces },
  } as unknown as PrismaClient;
}

describe("assertDemoDatabase", () => {
  it("passes for a demo database with both seed workspaces", async () => {
    await expect(assertDemoDatabase(fakeDb("oakportal", BOTH_WORKSPACES))).resolves.toBeUndefined();
  });

  it("refuses a database named fresh", async () => {
    await expect(assertDemoDatabase(fakeDb("oakportal_fresh", BOTH_WORKSPACES))).rejects.toThrow(/oakportal_fresh/);
  });

  it("refuses a database named live or prod, in any letter case", async () => {
    await expect(assertDemoDatabase(fakeDb("Oakportal_LIVE", BOTH_WORKSPACES))).rejects.toThrow(/Oakportal_LIVE/);
    await expect(assertDemoDatabase(fakeDb("oakportal-prod", BOTH_WORKSPACES))).rejects.toThrow(/oakportal-prod/);
  });

  it("refuses when the demo workspace is missing", async () => {
    const onlyOaktree = [{ slug: "oaktree", name: "Oaktree Solutions" }];
    await expect(assertDemoDatabase(fakeDb("oakportal", onlyOaktree))).rejects.toThrow(/"demo"/);
  });

  it("refuses when a workspace has the wrong seed name", async () => {
    const wrongName = [
      { slug: "oaktree", name: "Oaktree Solutions" },
      { slug: "demo", name: "Some other name" },
    ];
    await expect(assertDemoDatabase(fakeDb("oakportal", wrongName))).rejects.toThrow(/"demo"/);
  });

  it("names the database and never a connection string", async () => {
    const error = await assertDemoDatabase(fakeDb("oakportal_fresh", BOTH_WORKSPACES)).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toMatch(/postgres(ql)?:\/\//);
  });
});

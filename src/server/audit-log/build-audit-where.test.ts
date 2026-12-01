import { describe, expect, it } from "vitest";
import { buildAuditWhere } from "./build-audit-where";
import { auditExportSchema } from "./schemas";

const base = auditExportSchema.parse({});

describe("buildAuditWhere", () => {
  it("covers whole Singapore days from both ends", () => {
    const where = buildAuditWhere({ ...base, from: "2026-11-01", to: "2026-11-30" });
    expect(where.at).toEqual({
      gte: new Date("2026-11-01T00:00:00+08:00"),
      lt: new Date("2026-12-01T00:00:00+08:00"),
    });
  });

  it("maps text filters to case-insensitive contains and the channel to an exact match", () => {
    const where = buildAuditWhere({ ...base, actor: "mei", resource: "vault", action: "DELETED", channel: "MCP" });
    expect(where).toMatchObject({
      actorName: { contains: "mei", mode: "insensitive" },
      resource: { contains: "vault", mode: "insensitive" },
      action: { contains: "DELETED", mode: "insensitive" },
      channel: "MCP",
    });
  });

  it("matches an action typed as words against the stored code", () => {
    expect(buildAuditWhere({ ...base, action: " company  updated " }).action).toEqual({ contains: "company\\_updated", mode: "insensitive" });
  });

  it("adds nothing for empty filters", () => {
    expect(buildAuditWhere(base)).toEqual({});
  });
});

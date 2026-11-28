import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The five CSV export routes. Each answers 403 JSON with no file for a missing session or a missing permission,
// and a CSV attachment (UTF-8 BOM, never cached) for a person with the read permission.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));

import { GET as acraExport } from "@/app/(staff)/acra/export/route";
import { GET as billingExport } from "@/app/(staff)/money/billing/export/route";
import { GET as companyAuditExport } from "@/app/(staff)/companies/[id]/audit/export/route";
import { GET as contactAuditExport } from "@/app/(staff)/contacts/[id]/audit/export/route";
import { GET as setupAuditExport } from "@/app/(staff)/setup/audit/export/route";

type Handler = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>;

const workspaces: string[] = [];
let full: Ctx;
let none: Ctx;
let companyId: string;
let contactId: string;

beforeAll(async () => {
  const ws = await makeWorkspace("csv-routes");
  workspaces.push(ws.id);
  const fullRole = await makeRole(ws.id, [
    ["audit", "READ"],
    ["companies", "READ"],
    ["contacts", "READ"],
    ["acra", "READ"],
    ["billing", "READ"],
  ]);
  const noneRole = await makeRole(ws.id, []);
  const fullUser = await makeUser({ name: "Mei Ling Tan" });
  const noneUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(fullUser.id, ws.id, fullRole.id);
  await makeMembership(noneUser.id, ws.id, noneRole.id);
  full = personCtx(fullUser.id, ws.id, fullRole.id);
  none = personCtx(noneUser.id, ws.id, noneRole.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
  companyId = company.id;
  const contact = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Lim Wei Jie", contactType: "INDIVIDUAL" } });
  contactId = contact.id;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

beforeEach(() => {
  mocks.requireCtx.mockReset();
});

const ROUTES: { name: string; handler: Handler; url: string; id: () => string; csvTruncationHeader: boolean }[] = [
  { name: "company audit", handler: companyAuditExport as Handler, url: "/companies/x/audit/export", id: () => companyId, csvTruncationHeader: true },
  { name: "contact audit", handler: contactAuditExport as Handler, url: "/contacts/x/audit/export", id: () => contactId, csvTruncationHeader: true },
  { name: "ACRA register", handler: acraExport as Handler, url: "/acra/export?q=", id: () => "", csvTruncationHeader: true },
  { name: "setup audit log", handler: setupAuditExport as Handler, url: "/setup/audit/export", id: () => "", csvTruncationHeader: true },
  { name: "billing view", handler: billingExport as Handler, url: "/money/billing/export", id: () => "", csvTruncationHeader: false },
];

function call(route: (typeof ROUTES)[number]) {
  return route.handler(new Request("http://localhost" + route.url), { params: Promise.resolve({ id: route.id() }) });
}

describe.each(ROUTES)("CSV export: $name", (route) => {
  it("answers 403 JSON with no file when there is no session", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const res = await call(route);
    expect(res.status).toBe(403);
    expect(res.headers.get("content-disposition")).toBeNull();
    expect(await res.json()).toEqual({ error: "Sign in to continue." });
  });

  it("answers 403 JSON with no file when the person lacks the read permission", async () => {
    mocks.requireCtx.mockResolvedValue(none);
    const res = await call(route);
    expect(res.status).toBe(403);
    expect(res.headers.get("content-disposition")).toBeNull();
    expect(res.headers.get("content-type")).toContain("application/json");
  });

  it("answers 200 with a UTF-8 CSV attachment for a person with the read permission", async () => {
    mocks.requireCtx.mockResolvedValue(full);
    const res = await call(route);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("attachment");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-export-truncated") !== null).toBe(route.csvTruncationHeader);
    // Response.text() drops a leading BOM, so the bytes are read directly.
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf]);
  });
});

import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { isScoreConnected } from "@/server/home/is-score-connected";
import { loadHomeData } from "@/server/home/load-home-data";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const SUFFIX = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const FULL_GRANTS = [
  "deadlines:read",
  "tasks:read",
  "esigning:read",
  "intake:read",
  "intake:approve",
  "billing:read",
  "vault:read",
  "generation:read",
  "connectors:read",
];

let workspaceId = "";
let userId = "";
let full: Ctx;

beforeAll(async () => {
  const created = await createTestWorkspace(db, "home");
  workspaceId = created.workspaceId;
  const user = await db.user.create({
    data: { email: "home-test-" + SUFFIX + "@example.test", name: "Home Test Person" },
  });
  userId = user.id;
  full = makeSystemCtx(workspaceId, "Home test", FULL_GRANTS);
  const scoped = getScopedDb(full);
  await scoped.esigningEnvelope.create({
    data: {
      workspaceId,
      createdById: userId,
      title: "Home test envelope",
      status: "DECLINED",
      certificateId: "home-cert-" + SUFFIX,
    },
  });
  await scoped.proposal.create({
    data: {
      workspaceId,
      source: "AGENT",
      sourceName: "Home test agent",
      resource: "companies",
      changes: {},
      title: "Home test proposal",
      sourceKind: "AGENT",
      status: "PENDING",
    },
  });
  await scoped.connector.create({
    data: {
      workspaceId,
      type: "AI",
      name: "Home test connector",
      provider: "test",
      configEncrypted: "not-a-secret",
      lastTestStatus: "FAILED",
      status: "ENABLED",
    },
  });
  await scoped.scoreConnection.create({
    data: { workspaceId, baseUrl: "https://score.example.test", status: "CONNECTED" },
  });
});

afterAll(async () => {
  if (!workspaceId) return;
  await deleteTestWorkspace(db, workspaceId);
  if (userId) await db.user.delete({ where: { id: userId } });
});

describe("Home page data", () => {
  it("Start here picks the declined envelope ahead of the pending approval", async () => {
    const home = await loadHomeData(full, new Date());
    expect(home.startHere?.source).toBe("attention-envelope");
    expect(home.startHere?.title).toBe("Home test envelope");
  });

  it("lists the pending proposal for approvers", async () => {
    const home = await loadHomeData(full, new Date());
    expect(home.forApproval.count).toBeGreaterThanOrEqual(1);
    expect(home.forApproval.items.map((item) => item.source)).toContain("pending-approval");
  });

  it("lists the connector whose last test failed under Need a fix", async () => {
    const home = await loadHomeData(full, new Date());
    expect(home.needAFix.count).toBeGreaterThanOrEqual(1);
    expect(home.needAFix.items.map((item) => item.title)).toContain("Home test connector");
  });

  it("reports Score connected from the workspace connection", async () => {
    expect(await isScoreConnected(full)).toBe(true);
    const home = await loadHomeData(full, new Date());
    expect(home.scoreConnected).toBe(true);
  });

  it("limits every list and count to the picked company", async () => {
    const home = await loadHomeData(full, new Date(), "company-with-no-records");
    expect(home.startHere).toBeNull();
    expect(home.needAFix.count).toBe(0);
    expect(home.needAFix.items).toEqual([]);
    expect(home.forApproval.count).toBe(0);
    expect(home.dueThisWeek.count).toBe(0);
  });

  it("shows nothing from sources the user cannot read", async () => {
    const none = makeSystemCtx(workspaceId, "Home test no grants", []);
    const home = await loadHomeData(none, new Date());
    expect(home.startHere).toBeNull();
    expect(home.needAFix.count).toBe(0);
    expect(home.needAFix.items).toEqual([]);
    expect(home.forApproval.count).toBe(0);
    expect(home.dueThisWeek.count).toBe(0);
  });

  it("skips the envelope when esigning is not readable, and shows approvals to an approver", async () => {
    const approverOnly = makeSystemCtx(workspaceId, "Home test approver", ["intake:read", "intake:approve"]);
    const home = await loadHomeData(approverOnly, new Date());
    expect(home.startHere?.source).toBe("pending-approval");
    expect(home.forApproval.count).toBeGreaterThanOrEqual(1);
    expect(home.needAFix.count).toBe(0);
  });

  it("hides approvals from people who can read intake but not approve it", async () => {
    const reader = makeSystemCtx(workspaceId, "Home test reader", ["intake:read"]);
    const home = await loadHomeData(reader, new Date());
    expect(home.forApproval.count).toBe(0);
    expect(home.forApproval.items).toEqual([]);
  });
});

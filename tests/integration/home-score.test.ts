import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { loadHomeData } from "@/server/home/load-home-data";
import { setManualChoice } from "@/server/home/set-manual-choice";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "READ" | "APPROVE"][] = [
  ["esigning", "READ"],
  ["intake", "READ"],
  ["intake", "APPROVE"],
  ["tasks", "READ"],
  ["deadlines", "READ"],
  ["companies", "READ"],
];

let workspaceId = "";
let userId = "";
let envelopeId = "";
let companyId = "";
let ctx: Ctx;

async function states(c: Ctx = ctx) {
  const home = await loadHomeData(c, new Date());
  return home;
}

beforeAll(async () => {
  const vault = await makeVaultUser("home-score", GRANTS);
  workspaceId = vault.workspaceId;
  userId = vault.userId;
  companyId = vault.company.id;
  ctx = vault.ctx;
  await db.scoreConnection.create({ data: { workspaceId, baseUrl: "https://score.example.test", status: "CONNECTED" } });
  await db.scoreTrigger.create({
    data: { workspaceId, kind: "DECLINED_ENVELOPE", triggerUrl: "http://127.0.0.1:8740/hooks/x", secretEncrypted: "x", enabled: true },
  });
  const envelope = await db.esigningEnvelope.create({
    data: {
      workspaceId, createdById: userId, title: "Kopi Lane engagement letter", status: "DECLINED",
      certificateId: "home-score-" + Date.now().toString(36), companyId,
    },
  });
  envelopeId = envelope.id;
});

beforeEach(async () => {
  await db.scoreJobLink.deleteMany({ where: { workspaceId } });
  await db.proposal.deleteMany({ where: { workspaceId } });
  await db.scoreManualChoice.deleteMany({ where: { workspaceId } });
});

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

async function addLink() {
  await db.scoreJobLink.create({
    data: { workspaceId, kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: envelopeId, status: "SENT", createdById: userId },
  });
}

async function addDraft(status: "PENDING" | "REJECTED" = "PENDING") {
  return db.proposal.create({
    data: {
      workspaceId, source: "SCORE", sourceKind: "AGENT", sourceName: "Score", resource: "tasks", status,
      title: "Chase Kopi Lane about the engagement letter", companyId, changes: { title: "Chase the signer" },
    },
  });
}

describe("Start here Score states", () => {
  it("offers Score when it is connected, the trigger is on and no job is open", async () => {
    const home = await states();
    expect(home.startHere?.id).toBe("envelope-" + envelopeId);
    expect(home.startHereScore?.state).toBe("offer");
    expect(home.startHereScore?.target).toEqual({ kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: envelopeId });
    expect(home.startHere?.scoreDrafted).toBe(false);
  });

  it("shows working, and the Score tag, while a job is open with nothing back", async () => {
    await addLink();
    const home = await states();
    expect(home.startHereScore?.state).toBe("working");
    // The tag follows the job: Score is asked about it when the tag is drawn (HomeJobScoreTag).
    expect(home.startHere).toMatchObject({ scoreDrafted: false, scoreJob: { kind: "DECLINED_ENVELOPE", resourceId: envelopeId } });
    expect(home.scoreJobs.length).toBe(1);
  });

  it("keeps a job older than 24 hours for the strip, which asks Score whether it still waits", async () => {
    await db.scoreJobLink.create({
      data: { workspaceId, kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: envelopeId, status: "SENT", jobId: "job_old", createdById: userId, createdAt: new Date(Date.now() - 3 * 86_400_000) },
    });
    expect((await states()).scoreJobs.map((job) => job.jobId)).toEqual(["job_old"]);
  });

  it("asks about the last job of more than 24 hours ago before it offers Score again, and brings no draft with it", async () => {
    const old = (days: number, jobId: string, over: object = {}) =>
      db.scoreJobLink.create({
        data: { workspaceId, kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: envelopeId, status: "SENT", jobId, createdById: userId, createdAt: new Date(Date.now() - days * 86_400_000), ...over },
      });
    await old(5, "job_older");
    await old(3, "job_last");
    await old(2, "job_other_record", { resourceId: "another" });
    // Another agent's proposal for the same company, made since.
    await db.proposal.create({ data: { workspaceId, source: "SCORE", sourceKind: "AGENT", sourceName: "Score", resource: "tasks", title: "ZZ UX TEST unrelated", companyId, changes: { title: "x" } } });
    expect((await states()).startHereScore).toMatchObject({ state: "working", job: { jobId: "job_last" }, afterJob: "offer", draft: null });
  });

  it("offers Score at once when the last job is younger and was answered, also with an old one behind it", async () => {
    await db.scoreJobLink.create({
      data: { workspaceId, kind: "DECLINED_ENVELOPE", resource: "esigning", resourceId: envelopeId, status: "SENT", jobId: "job_old", createdById: userId, createdAt: new Date(Date.now() - 3 * 86_400_000) },
    });
    await addLink();
    await addDraft("REJECTED");
    expect((await states()).startHereScore?.state).toBe("offer");
  });

  it("shows the draft once an agent proposal is pending for the company, and tags the For approval row", async () => {
    await addLink();
    const draft = await addDraft();
    const home = await states();
    expect(home.startHereScore?.state).toBe("draft");
    expect(home.startHereScore?.draft?.proposalId).toBe(draft.id);
    expect(home.startHereScore?.draft?.canApprove).toBe(true);
    expect(home.forApproval.items.find((item) => item.id === "proposal-" + draft.id)?.scoreDrafted).toBe(true);
  });

  it("hides Approve from a person who cannot approve intake, but still shows the draft and Edit", async () => {
    const reader = await makeVaultUser("home-score-reader", GRANTS.filter(([, action]) => action !== "APPROVE"));
    await db.scoreConnection.create({ data: { workspaceId: reader.workspaceId, baseUrl: "https://score.example.test", status: "CONNECTED" } });
    const envelope = await db.esigningEnvelope.create({
      data: {
        workspaceId: reader.workspaceId, createdById: reader.userId, title: "Pasir Ridge letter", status: "DECLINED",
        certificateId: "home-score-r-" + Date.now().toString(36), companyId: reader.company.id,
      },
    });
    await db.proposal.create({
      data: {
        workspaceId: reader.workspaceId, source: "SCORE", sourceKind: "AGENT", sourceName: "Score", resource: "tasks",
        title: "Chase Pasir Ridge", companyId: reader.company.id, resourceId: envelope.id, changes: {},
      },
    });
    const home = await states(reader.ctx);
    expect(home.startHere?.id).toBe("envelope-" + envelope.id);
    expect(home.startHereScore?.state).toBe("draft");
    expect(home.startHereScore?.draft?.canApprove).toBe(false);
    await deleteTestWorkspace(db, reader.workspaceId);
  });

  it("goes back to the offer once the draft was decided (the job is answered)", async () => {
    await addLink();
    await addDraft("REJECTED");
    const home = await states();
    expect(home.startHereScore?.state).toBe("offer");
  });

  it("shows the plain steps after Do it myself, for that person only", async () => {
    await addLink();
    await setManualChoice(ctx, { itemKey: "envelope-" + envelopeId });
    expect((await states()).startHereScore?.state).toBe("manual");
    const other = await makeVaultUser("home-score-other", GRANTS);
    expect(await db.scoreManualChoice.count({ where: { workspaceId: other.workspaceId } })).toBe(0);
    await deleteTestWorkspace(db, other.workspaceId);
  });

  it("shows the plain steps to an agent and when Score is not connected", async () => {
    await addLink();
    const agent: Ctx = { ...ctx, actor: "agent", channel: "mcp" };
    expect((await states(agent)).startHereScore?.state).toBe("manual");
    await db.scoreConnection.update({ where: { workspaceId }, data: { status: "DISCONNECTED" } });
    const off = await states();
    expect(off.scoreConnected).toBe(false);
    expect(off.startHereScore?.state).toBe("manual");
    expect(off.scoreJobs).toEqual([]);
    await db.scoreConnection.update({ where: { workspaceId }, data: { status: "CONNECTED" } });
  });
});

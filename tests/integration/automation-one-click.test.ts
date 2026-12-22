import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { findConnectorInUse } from "@/server/connectors/find-connector-in-use";
import { EnableRefusedError } from "@/server/automations/enable-refused-error";
import { turnOnFormAiReview } from "@/server/automations/turn-on-form-ai-review";
import { turnOnInTransaction } from "@/server/automations/turn-on-in-transaction";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";

// "Turn on AI review" on the form page (DECISIONS 10).
vi.mock("@/lib/ai/complete", () => ({ complete: vi.fn() }));
// The real turn-on, unless a test makes it fail once (as when it finds a rival review turned on meanwhile, or the row changed).
vi.mock("@/server/automations/turn-on-in-transaction", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/automations/turn-on-in-transaction")>();
  return { turnOnInTransaction: vi.fn(real.turnOnInTransaction) };
});

// The real look for the connector, so one test can change things right after it.
vi.mock("@/server/connectors/find-connector-in-use", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/connectors/find-connector-in-use")>();
  return { findConnectorInUse: vi.fn(real.findConnectorInUse) };
});
let realFind: typeof findConnectorInUse;
beforeAll(async () => {
  realFind = (await vi.importActual<typeof import("@/server/connectors/find-connector-in-use")>("@/server/connectors/find-connector-in-use")).findConnectorInUse;
});

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function fixture(label: string, withConnector = true) {
  const fx = await makeBuilderFixture(label, AUTOMATION_GRANTS, withConnector);
  workspaces.push(fx.workspaceId);
  return fx;
}
const count = (workspaceId: string) => db.automation.count({ where: { workspaceId } });

describe("turn on AI review for a form", () => {
  it("makes the automation with one AI review step and turns it on", async () => {
    const fx = await fixture("au-one-click");
    const made = await turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId });
    const row = await db.automation.findFirstOrThrow({ where: { id: made.id } });
    expect(row).toMatchObject({ name: "AI review: ZZ Harbourline onboarding", trigger: "FORM_SUBMITTED", formId: fx.formId, conditions: {}, status: "ENABLED", ownerUserId: fx.staff.userId });
    const steps = await db.automationStep.findMany({ where: { automationId: made.id } });
    expect(steps.map((step) => step.actionType)).toEqual(["AI_REVIEW"]);
  });

  it("uses another name when an archived automation still holds it", async () => {
    const fx = await fixture("au-one-click-name");
    const first = await turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId });
    await db.automation.update({ where: { id: first.id }, data: { status: "ARCHIVED", deletedAt: new Date() } });
    const second = await turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId });
    expect(second.name).toBe("AI review: ZZ Harbourline onboarding (2)");
  });

  it("refuses with the problems in plain words, and leaves no automation behind", async () => {
    const fx = await fixture("au-one-click-none", false);
    const error = await turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId }).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(EnableRefusedError);
    expect((error as EnableRefusedError).problems).toEqual(["No AI connector is set up yet. Add one in Setup › Connectors."]);
    expect(await count(fx.workspaceId)).toBe(0);
  });

  it("leaves no draft behind when the turn-on itself refuses", async () => {
    const fx = await fixture("au-one-click-late");
    vi.mocked(turnOnInTransaction).mockRejectedValueOnce(new ConflictError("ZZ UX TEST refused"));
    await expect(turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId })).rejects.toThrow("ZZ UX TEST refused");
    expect(await count(fx.workspaceId)).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_CREATED" } })).toBe(0);
  });

  it.each(["form", "connector"])("turns nothing on when the %s goes between the checks and the turn-on", async (gone) => {
    const fx = await fixture("au-one-click-gone-" + gone);
    // The change is made while the click is still outside its transaction: right after its connector check.
    vi.mocked(findConnectorInUse).mockImplementationOnce(async (ctx, type) => {
      const found = await realFind(ctx, type);
      if (gone === "form") await db.form.update({ where: { id: fx.formId }, data: { deletedAt: new Date() } });
      else await db.connector.updateMany({ where: { workspaceId: fx.workspaceId, type: "AI" }, data: { status: "DISABLED" } });
      return found;
    });
    await expect(turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId })).rejects.toThrow("Nothing was turned on");
    expect(await count(fx.workspaceId)).toBe(0);
  });

  it("asks to try again when the name is taken while it is being made", async () => {
    const fx = await fixture("au-one-click-clash");
    // Another request holds the name and has not committed: the look finds it free, and the write then hits the unique key.
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let written!: () => void;
    const isWritten = new Promise<void>((resolve) => (written = resolve));
    let holder = 0;
    // A long limit: on a busy machine the click may take a while to reach its insert.
    const holding = db.$transaction(async (tx) => {
      holder = (await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`)[0]!.pid;
      await tx.automation.create({
        data: { workspaceId: fx.workspaceId, name: "AI review: ZZ Harbourline onboarding", trigger: "FORM_SUBMITTED", conditions: {}, status: "DRAFT", createdById: fx.staff.userId },
      });
      written();
      await released;
    }, { timeout: 60_000 });
    await isWritten;
    const clicked = turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId }).catch((err: unknown) => err);
    // Release only once the click's insert is waiting on the held name, so its look has already run.
    const waiting = () => db.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_stat_activity WHERE ${holder}::int = ANY(pg_blocking_pids(pid))`;
    await vi.waitFor(async () => expect((await waiting())[0]!.n).toBeGreaterThan(0), { timeout: 30_000, interval: 50 });
    release();
    await holding;
    const error = await clicked;
    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain("Try again");
  });

  it.each(["PAUSED", "DRAFT"] as const)("refuses when a %s AI review automation exists for the form", async (status) => {
    const fx = await fixture("au-one-click-" + status.toLowerCase());
    const there = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: there.id, position: 0, actionType: "AI_REVIEW", config: {} } });
    await expect(turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId })).rejects.toThrow(ConflictError);
    expect(await count(fx.workspaceId)).toBe(1);
  });

  it("makes one automation when asked twice at once", async () => {
    const fx = await fixture("au-one-click-double");
    const results = await Promise.allSettled([turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId }), turnOnFormAiReview(fx.staff.ctx, { formId: fx.formId })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    // The loser finds the winner's automation, rather than failing on the name.
    expect(results.find((result) => result.status === "rejected")?.reason).toBeInstanceOf(ConflictError);
    expect(results.find((result) => result.status === "rejected")?.reason.message).toContain("already has an AI review automation");
    expect(await count(fx.workspaceId)).toBe(1);
  });

  it.each([["UPDATE"], ["APPROVE"]])("refuses a member without automations %s", async (missing) => {
    const fx = await fixture("au-one-click-perm-" + missing.toLowerCase());
    const member = await addMember(fx.workspaceId, AUTOMATION_GRANTS.filter(([resource, action]) => resource !== "automations" || action !== missing));
    await expect(turnOnFormAiReview(member.ctx, { formId: fx.formId })).rejects.toThrow(PermissionError);
    expect(await count(fx.workspaceId)).toBe(0);
  });
});

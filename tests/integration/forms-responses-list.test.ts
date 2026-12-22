import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { responseReference } from "@/server/forms/responses/response-reference";
import { listSubmissions } from "@/server/forms/list-submissions";
import { countNewResponses } from "@/server/forms/count-new-responses";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { makeResponseFixture } from "./helpers/make-response-fixture";
import { makeVaultUser } from "./helpers/make-vault-user";

let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let otherWorkspaceId: string;
let readerCtx: Awaited<ReturnType<typeof makeVaultUser>>["ctx"];

const NRIC = "S1234567A";

beforeAll(async () => {
  fx = await makeResponseFixture("forms-list");
  // 260 plain responses, one minute apart, so the 200-row cap would hide the oldest 60.
  const start = Date.UTC(2026, 0, 1, 0, 0, 0);
  await db.formSubmission.createMany({
    data: Array.from({ length: 260 }, (_unused, n) => ({
      id: "list-" + String(n).padStart(4, "0"),
      workspaceId: fx.workspaceId,
      formId: fx.formId,
      answers: { name: "Person " + n },
      respondentName: "Person " + n,
      submittedAt: new Date(start + n * 60_000),
    })),
  });
  const other = await makeVaultUser("forms-list-other", [["forms", "READ"]]);
  otherWorkspaceId = other.workspaceId;
  readerCtx = other.ctx;
  const foreignForm = await db.form.create({ data: { workspaceId: other.workspaceId, title: "Foreign", slug: "foreign-list", publicId: "foreign-list", status: "PUBLISHED" } });
  await db.formSubmission.create({ data: { workspaceId: other.workspaceId, formId: foreignForm.id, answers: {}, respondentName: "Person 1 foreign" } });
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, otherWorkspaceId);
});

describe("the responses list", () => {
  it("reaches every response past the 200th, with stable pages and the right total", async () => {
    const ids: string[] = [];
    for (let page = 1; page <= 6; page++) {
      const result = await listSubmissions(fx.staff.ctx, { formId: fx.formId, page, pageSize: 50 });
      expect(result.total).toBe(260);
      ids.push(...result.rows.map((row) => row.id));
    }
    expect(ids).toHaveLength(260);
    expect(new Set(ids).size).toBe(260);
    // Newest first, and the oldest response (past the old 200 cap) is on the last page.
    expect(ids[0]).toBe("list-0259");
    expect(ids[259]).toBe("list-0000");
  });

  it("shows the last real page when the page asked for is past the end", async () => {
    const result = await listSubmissions(fx.staff.ctx, { formId: fx.formId, page: 99, pageSize: 50 });
    expect(result.page).toBe(6);
    expect(result.rows).toHaveLength(10);
    expect(result.rows[9]!.reference).toBe(responseReference("list-0000"));
    expect(result.total).toBe(260);
    const none = await listSubmissions(fx.staff.ctx, { formId: fx.formId, page: 3, tags: ["no such tag"] });
    expect(none.rows).toEqual([]);
    expect(none.total).toBe(0);
  });

  it("filters before it pages, so a filter finds responses past the cap", async () => {
    await db.formSubmission.update({ where: { id: "list-0000" }, data: { metadata: { responseTags: ["Old one"] } } });
    const found = await listSubmissions(fx.staff.ctx, { formId: fx.formId, tags: ["old one"] });
    expect(found.rows.map((row) => row.id)).toEqual(["list-0000"]);
    expect(found.total).toBe(1);
  });

  it("filters by each status word, reading imported Oakcloud words too", async () => {
    const f = await makeResponseFixture("forms-list-status");
    try {
      const reviewed = await f.addResponse({ metadata: { reviewedAt: "2026-01-02T00:00:00.000Z" } });
      const importedReviewed = await f.addResponse({ metadata: { responseReviewStatus: "reviewed" } });
      const follow = await f.addResponse({ metadata: { responseReviewStatus: "needs_follow_up" } });
      const archived = await f.addResponse({ metadata: { responseReviewStatus: "archived" } });
      const flagged = await f.addResponse({ hasUnresolvedAiWarning: true });
      const plain = await f.addResponse();
      const sent = await f.addResponse();
      await db.proposal.create({ data: { workspaceId: f.workspaceId, source: "FORM", sourceName: "Form", resource: "companies", changes: {}, sourceKind: "FORM", sourceRef: sent.id } });
      const idsFor = async (status: string) => (await listSubmissions(f.staff.ctx, { formId: f.formId, status })).rows.map((row) => row.id).sort();
      expect(await idsFor("reviewed")).toEqual([reviewed.id, importedReviewed.id].sort());
      expect(await idsFor("needs_follow_up")).toEqual([follow.id]);
      expect(await idsFor("archived")).toEqual([archived.id]);
      expect(await idsFor("flagged")).toEqual([flagged.id]);
      expect(await idsFor("new")).toEqual([plain.id]);
      expect(await idsFor("intake")).toEqual([sent.id]);
      expect((await idsFor("all")).length).toBe(7);
      const all = (await listSubmissions(f.staff.ctx, { formId: f.formId })).rows;
      expect(all.find((row) => row.id === importedReviewed.id)?.status).toBe("Reviewed");
      expect(all.find((row) => row.id === follow.id)?.status).toBe("Needs follow-up");
      expect(all.find((row) => row.id === archived.id)?.status).toBe("Archived");
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("searches name, email, company, the typed company, tags and the reference, never other answers", async () => {
    // Searching by the linked company's name needs companies:read.
    const f = await makeResponseFixture("forms-list-search", [["forms", "READ"], ["companies", "READ"]]);
    try {
      const company = await db.company.create({ data: { workspaceId: f.workspaceId, uen: "201900001A", name: "Sembawang Marine Pte. Ltd." } });
      const byName = await f.addResponse({ respondentName: "Arjun Nair" });
      const byEmail = await f.addResponse({ respondentEmail: "wei.jie@example.test" });
      const byCompany = await f.addResponse({ companyId: company.id });
      const byTyped = await f.addResponse({ answers: { company: "Tampines Bakery" } });
      const byTag = await f.addResponse({ metadata: { responseTags: ["Priority client"] } });
      const withId = await f.addResponse({ answers: { name: NRIC } });
      const find = async (q: string) => (await listSubmissions(f.staff.ctx, { formId: f.formId, q })).rows.map((row) => row.id);
      expect(await find("arjun")).toEqual([byName.id]);
      expect(await find("wei.jie@")).toEqual([byEmail.id]);
      expect(await find("sembawang")).toEqual([byCompany.id]);
      expect(await find("tampines")).toEqual([byTyped.id]);
      expect(await find("priority")).toEqual([byTag.id]);
      expect(await find(byName.id.slice(-8))).toEqual([byName.id]);
      // Another answer is not searched, so an ID number typed into a name box cannot be confirmed.
      expect(await find(NRIC)).toEqual([]);
      expect(await find(NRIC.slice(1, 6))).toEqual([]);
      expect(withId.id).toBeTruthy();
      // % and _ are plain characters, not wildcards.
      expect(await find("%")).toEqual([]);
      expect(await find("_")).toEqual([]);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("shows and searches the company linked in intake, unless the response has its own or the link was removed (NF13)", async () => {
    const f = await makeResponseFixture("forms-list-link", [["forms", "READ"], ["companies", "READ"]]);
    try {
      const company = (uen: string, name: string) => db.company.create({ data: { workspaceId: f.workspaceId, uen, name } });
      const intake = await company("201900002B", "ZZ UX TEST Intake Pte. Ltd.");
      const own = await company("201900003C", "ZZ UX TEST Own Pte. Ltd.");
      const inIntake = async (extra: Record<string, unknown>) => {
        const response = await f.addResponse(extra);
        await db.proposal.create({ data: { workspaceId: f.workspaceId, source: "FORM", sourceName: "Form", resource: "forms", changes: {}, sourceKind: "FORM", sourceRef: response.id, companyId: intake.id } });
        return response;
      };
      const old = await inIntake({});
      const relinked = await inIntake({ companyId: own.id });
      await inIntake({ metadata: { removedLinks: { company: intake.id } } });
      // Removed one company, then another was linked in Intake: that one shows and is searched.
      const later = await f.addResponse({ metadata: { removedLinks: { company: intake.id } } });
      const newer = await company("201900004D", "ZZ UX TEST Later Pte. Ltd.");
      await db.proposal.create({ data: { workspaceId: f.workspaceId, source: "FORM", sourceName: "Form", resource: "forms", changes: {}, sourceKind: "FORM", sourceRef: later.id, companyId: newer.id } });
      const find = async (ctx: typeof f.staff.ctx, q: string) => (await listSubmissions(ctx, { formId: f.formId, q })).rows.map((row) => row.id);
      expect(await find(f.staff.ctx, "ux test intake")).toEqual([old.id]);
      expect(await find(f.staff.ctx, "ux test own")).toEqual([relinked.id]);
      expect(await find(f.staff.ctx, "ux test later")).toEqual([later.id]);
      // Without companies:read the name is neither shown nor searched.
      const formsOnly = await makeRole(f.workspaceId, [["forms", "READ"]]);
      const reader = await makeUser({ name: "ZZ UX TEST Reader" });
      await makeMembership(reader.id, f.workspaceId, formsOnly.id);
      expect(await find(personCtx(reader.id, f.workspaceId, formsOnly.id), "ux test")).toEqual([]);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("includes and leaves out tags, and cuts the date range at Singapore midnight", async () => {
    const f = await makeResponseFixture("forms-list-range");
    try {
      const a = await f.addResponse({ metadata: { responseTags: ["Urgent", "VIP"] }, submittedAt: new Date("2026-03-09T15:59:00Z") }); // 9 Mar 23:59 SGT
      const b = await f.addResponse({ metadata: { responseTags: ["urgent"] }, submittedAt: new Date("2026-03-09T16:00:00Z") }); // 10 Mar 00:00 SGT
      const c = await f.addResponse({ submittedAt: new Date("2026-03-10T15:59:00Z") }); // 10 Mar 23:59 SGT
      const d = await f.addResponse({ submittedAt: new Date("2026-03-10T16:00:00Z") }); // 11 Mar 00:00 SGT
      const idsFor = async (input: Record<string, unknown>) => (await listSubmissions(f.staff.ctx, { formId: f.formId, ...input })).rows.map((row) => row.id).sort();
      expect(await idsFor({ tags: ["URGENT"] })).toEqual([a.id, b.id].sort());
      expect(await idsFor({ tags: ["urgent"], notTags: ["vip"] })).toEqual([b.id]);
      expect(await idsFor({ from: "2026-03-10", to: "2026-03-10" })).toEqual([b.id, c.id].sort());
      expect(await idsFor({ from: "2026-03-11" })).toEqual([d.id]);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("offers answer columns from the form's table settings and drops a key that no longer exists", async () => {
    const f = await makeResponseFixture("forms-list-columns");
    try {
      await db.form.update({ where: { id: f.formId }, data: { settings: { responseTable: { summaryFieldKeys: ["email", "gone_key"], columnOrder: ["email", "name"] } } } });
      await f.addResponse({ answers: { name: "Mei Ling Tan", email: "mei@example.test", passport: ["u-1"] } });
      const page = await listSubmissions(f.staff.ctx, { formId: f.formId });
      expect(page.answerColumns.map((column) => column.key)).toEqual(["email", "name", "company", "passport"]);
      expect(page.answerColumns.filter((column) => column.onByDefault).map((column) => column.key)).toEqual(["email"]);
      expect(page.rows[0]?.cells.email).toBe("mei@example.test");
      // The browser gets short texts, never the raw answers.
      expect(JSON.stringify(page.rows[0])).not.toContain('"answers"');
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("shows ID numbers masked in a cell", async () => {
    const f = await makeResponseFixture("forms-list-mask");
    try {
      await f.addResponse({ answers: { name: "Customer " + NRIC } });
      const page = await listSubmissions(f.staff.ctx, { formId: f.formId });
      expect(page.rows[0]?.cells.name).not.toContain(NRIC);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("never lists another form's, another workspace's or a deleted response", async () => {
    const f = await makeResponseFixture("forms-list-scope");
    try {
      const live = await f.addResponse();
      await f.addResponse({ deletedAt: new Date() });
      const result = await listSubmissions(f.staff.ctx, { formId: f.formId });
      expect(result.rows.map((row) => row.id)).toEqual([live.id]);
      await expect(listSubmissions(readerCtx, { formId: f.formId })).rejects.toThrow();
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });

  it("needs the forms read permission", async () => {
    const bare = await makeVaultUser("forms-list-bare", [["companies", "READ"]]);
    try {
      await expect(listSubmissions(bare.ctx, { formId: fx.formId })).rejects.toThrow(PermissionError);
    } finally {
      await deleteTestWorkspace(db, bare.workspaceId);
    }
  });

  it("counts the waiting responses the same way as the list's status words", async () => {
    const f = await makeResponseFixture("forms-list-badge");
    try {
      await f.addResponse({ metadata: { responseReviewStatus: "reviewed" } });
      await f.addResponse({ metadata: { responseReviewStatus: "archived" } });
      await f.addResponse({ metadata: { responseReviewStatus: "needs_follow_up" } });
      await f.addResponse();
      expect(await countNewResponses(f.staff.ctx)).toBe(2);
    } finally {
      await deleteTestWorkspace(db, f.workspaceId);
    }
  });
});

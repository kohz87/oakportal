import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getScreeningSummary } from "@/server/companies/get-screening-summary";
import { upsertConnector } from "@/server/connectors/upsert-connector";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { listContactScreenings } from "@/server/contacts/screening/list-contact-screenings";
import { decideCompanyScreening } from "@/server/screening/decide-company-screening";
import { getScreeningOverview } from "@/server/screening/get-screening-overview";
import { listScreeningCandidates } from "@/server/screening/list-screening-candidates";
import { startScreeningRun } from "@/server/screening/start-screening-run";
import { runScreeningQueue } from "@/server/screening/run/run-screening-queue";
import { FAKE_ACCOUNT_ID, FAKE_PASSWORD, FAKE_USERNAME } from "../helpers/fake-sentroweb/fake-account";
import type { FakeOptions, FakeSentroweb } from "../helpers/fake-sentroweb/fake-sentroweb-types";
import { startFakeSentroweb } from "../helpers/fake-sentroweb/start-fake-sentroweb";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// Stands in for a database that fails while a paid result is saved.
const { failSaving } = vi.hoisted(() => ({ failSaving: { on: false } }));
vi.mock("@/server/screening/run/update-company-screening", async (load) => {
  const real = await load<typeof import("@/server/screening/run/update-company-screening")>();
  return { updateCompanyScreening: (...args: Parameters<typeof real.updateCompanyScreening>) => (failSaving.on ? Promise.reject(new Error("ZZ database is gone")) : real.updateCompanyScreening(...args)) };
});

const GRANTS: Parameters<typeof makeVaultUser>[1] = [
  ["contacts", "READ"], ["contacts", "UPDATE"], ["contacts", "DELETE"], ["companies", "READ"], ["vault", "READ"], ["connectors", "READ"], ["connectors", "CREATE"], ["connectors", "UPDATE"],
];

// A check in Sentroweb from the press on Run check to the saved result, with a made-up site in place of the real one.
describe("a Sentroweb check", { timeout: 120_000 }, () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let admin: ReturnType<typeof personCtx>;
  let site: FakeSentroweb;
  let connectorId = "";
  let companyId = "";
  const people: Record<string, string> = {};

  const connect = async (password = FAKE_PASSWORD) => {
    const values = { baseUrl: site.baseUrl, accountId: FAKE_ACCOUNT_ID, username: FAKE_USERNAME, password };
    const saved = await upsertConnector(admin, { ...(connectorId ? { id: connectorId } : {}), type: "SCREENING", values });
    connectorId = saved.id;
    await db.connector.update({ where: { id: connectorId }, data: { status: "ENABLED", isDefault: true } });
  };
  const useSite = async (options: Partial<FakeOptions> = {}) => {
    site = await startFakeSentroweb(options);
    await connect();
  };
  const start = (keys: string[], ctx = admin, target: object = { companyId }) => startScreeningRun(ctx, { target, keys, fuzzy: false });
  const overview = (ctx = admin) => getScreeningOverview(ctx, companyId, Object.values(people));
  const runOf = (id: string) => db.screeningRun.findUniqueOrThrow({ where: { id }, include: { checks: { orderBy: { position: "asc" } } } });

  beforeAll(async () => {
    staff = await makeVaultUser("sentroweb", GRANTS);
    const role = await makeRole(staff.workspaceId, GRANTS);
    await db.role.update({ where: { id: role.id }, data: { name: "Admin", isSystem: true } });
    const user = await makeUser({ name: "ZZ Admin" });
    await makeMembership(user.id, staff.workspaceId, role.id);
    admin = personCtx(user.id, staff.workspaceId, role.id);
  });
  beforeEach(async () => {
    const { workspaceId } = staff;
    companyId = (await db.company.create({ data: { workspaceId, uen: "ZZ" + Math.random().toString(36).slice(2, 10), name: "ZZ UX TEST Pte. Ltd." } })).id;
    const add = async (key: string, data: object) => {
      people[key] = (await db.contact.create({ data: { workspaceId, fullName: "ZZ UX TEST " + key, ...data } })).id;
      await db.companyOfficer.create({ data: { workspaceId, companyId, role: "DIRECTOR", name: "ZZ UX TEST " + key, contactId: people[key] } });
    };
    await add("Clear", { nationality: "Singaporean", dateOfBirth: new Date("1980-01-01"), gender: "FEMALE" });
    await add("Match", {});
    await db.companyOfficer.create({ data: { workspaceId, companyId, role: "DIRECTOR", name: "ZZ UX TEST Unlinked" } });
    await db.companyOfficer.create({ data: { workspaceId, companyId, role: "SECRETARY", name: "ZZ UX TEST Secretary" } });
  });
  afterEach(async () => {
    await site?.close();
  });
  afterAll(async () => {
    await deleteTestWorkspace(db, staff.workspaceId);
  });

  it("goes from the names to the results, the reports and the company's status, and a match stays open until an Admin decides", async () => {
    await useSite();
    const offered = await listScreeningCandidates(admin, { companyId });
    expect(offered.map(({ name, about, isChosen }) => [name, about, isChosen])).toEqual([
      ["ZZ UX TEST Pte. Ltd.", "The company. Searched by name.", true],
      ["ZZ UX TEST Clear", "Director. Searched by name, country (Singapore), date of birth and gender.", true],
      ["ZZ UX TEST Match", "Director. Searched by name.", true],
      ["ZZ UX TEST Unlinked", "Director. No contact linked, so they can’t be checked.", false],
    ]);
    expect(JSON.stringify(offered)).not.toContain("1980");
    const { runId } = await start(["company", people.Clear!, people.Match!]);
    await expect(start(["company"])).rejects.toThrow("can’t be checked now");
    expect(await overview()).toMatchObject({ run: { total: 3, done: 0 }, company: { progress: "Waiting" } });

    expect(await runScreeningQueue()).toEqual({ done: 1, stopped: 0, broken: 0 });
    expect(await runOf(runId)).toMatchObject({ status: "COMPLETED", creditsUsed: 3, activeKey: null, checks: [{ status: "CLEAR" }, { status: "CLEAR" }, { status: "POSSIBLE_MATCH" }] });
    expect(site.searches[1]).toMatchObject({ name: "ZZ UX TEST Clear", country: "Singapore" });
    const after = await overview();
    expect(after.run).toBeNull();
    expect(after.company).toMatchObject({ progress: null, failure: null, open: null, reportId: expect.any(String) });
    expect(after.contacts!.get(people.Clear!)).toMatchObject({ status: "Clear", failure: null, reportId: expect.any(String) });
    expect(after.contacts!.get(people.Match!)).toMatchObject({ status: "Possible match", matchCount: 3 });
    expect(await db.company.findUnique({ where: { id: companyId } })).toMatchObject({ screeningStatus: "Clear", screenedAt: expect.any(Date) });
    expect((await getScreeningSummary(admin)).possible.map(({ id }) => id)).toContain(companyId);

    const filed = await db.document.findMany({ where: { companyId }, include: { contactLinks: true, processingDocument: true } });
    expect(filed).toHaveLength(3);
    expect(filed.every((one) => one.documentType === "Sentroweb screening report" && one.processingDocument?.pipelineStatus === "FILED_NOT_READ")).toBe(true);
    expect(filed.flatMap((one) => one.contactLinks.map(({ contactId }) => contactId)).sort()).toEqual([people.Clear, people.Match].sort());
    const [found] = await listContactScreenings(admin, { contactId: people.Match! });
    expect(found).toMatchObject({ outcome: "POSSIBLE_MATCH", decision: null, createdBy: "ZZ Admin", sentroweb: { matchCount: 3, reportId: expect.any(String) } });
    expect(found!.sentroweb!.matches[0]!.name).toBeTruthy();
    // Just searched: offered again, but not chosen.
    expect((await listScreeningCandidates(admin, { companyId }))[0]).toMatchObject({ isChosen: false, about: "The company. Searched by name. Checked a few minutes ago." });
  });

  it("only an Admin starts one, only once it is set up, and only for names it can check", async () => {
    await useSite();
    await expect(start(["company"], staff.ctx)).rejects.toThrow("Only an Admin");
    await expect(start(["company"], { ...admin, actor: "agent" })).rejects.toThrow("Only an Admin");
    await expect(start([])).rejects.toThrow("at least one");
    await expect(start(Array.from({ length: 11 }, (_, at) => "k" + at))).rejects.toThrow("up to 10");
    const unlinked = (await listScreeningCandidates(admin, { companyId })).find((one) => one.blocked)!;
    await expect(start([unlinked.key])).rejects.toThrow("can’t be checked now");
    const both = await Promise.allSettled([start(["company"]), start([people.Clear!])]);
    expect(both.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    await db.connector.update({ where: { id: connectorId }, data: { status: "DISABLED" } });
    expect(await runScreeningQueue()).toMatchObject({ stopped: 1 });
    await expect(start(["company"])).rejects.toThrow("not set up yet");
    expect(site.count("authenticate")).toBe(0);
  });

  it("the company's own possible match is decided once", async () => {
    await useSite();
    await db.company.update({ where: { id: companyId }, data: { name: "ZZ UX TEST Match Pte. Ltd." } });
    await start(["company"]);
    await runScreeningQueue();
    const { open } = (await overview()).company;
    expect(open!.matches).toHaveLength(1);
    const decide = (ctx = admin, note = "Another country") => decideCompanyScreening(ctx, { checkId: open!.checkId, decision: "RULED_OUT", note });
    await expect(decide(staff.ctx)).rejects.toThrow("Only an Admin");
    await expect(decide(admin, " ")).rejects.toThrow("Say how you decided.");
    expect((await Promise.allSettled([decide(), decide()])).map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await db.company.findUnique({ where: { id: companyId } })).toMatchObject({ screeningStatus: "Clear" });
    expect((await overview()).company.open).toBeNull();
  });

  it("without the report nothing is clear, and a possible match stays one", async () => {
    await useSite({ pdfStatus: 500 });
    const { runId } = await start([people.Clear!, people.Match!]);
    await runScreeningQueue();
    expect(await listContactScreenings(admin, { contactId: people.Clear! })).toEqual([]);
    expect((await overview()).contacts!.get(people.Clear!)).toMatchObject({ status: "Not run", failure: { isSearched: true, reason: "Sentroweb’s report could not be saved." } });
    expect((await overview()).contacts!.get(people.Match!)).toMatchObject({ status: "Possible match", reportId: null });
    expect((await runOf(runId)).creditsUsed).toBe(2);
  });

  it("a refused sign-in costs nothing, leaves every name unsearched and says why", async () => {
    await useSite();
    await connect("wrong-password");
    const { runId } = await start(["company", people.Clear!]);
    await runScreeningQueue();
    expect(await runOf(runId)).toMatchObject({ status: "FAILED", errorCode: "LOGIN_FAILED", creditsUsed: 0, activeKey: null, checks: [{ status: "NOT_RUN", submittedAt: null }, { status: "NOT_RUN" }] });
    expect((await overview()).company.failure).toEqual({ reason: "Sentroweb did not accept the saved sign-in.", isSearched: false });
    expect(site.count("search")).toBe(0);
  });

  it("a check whose worker is gone is ended, never searched again, and counted as paid", async () => {
    await useSite();
    const { runId } = await start(["company", people.Clear!]);
    const [first] = (await runOf(runId)).checks;
    await db.screeningRun.update({ where: { id: runId }, data: { status: "RUNNING", claimToken: "gone" } });
    await db.screeningCheck.update({ where: { id: first!.id }, data: { submittedAt: new Date() } });
    expect(await runScreeningQueue()).toMatchObject({ done: 0, stopped: 1 });
    expect(await runOf(runId)).toMatchObject({ status: "FAILED", errorCode: "INTERRUPTED", creditsUsed: 1, checks: [{ status: "ERROR", errorCode: "INTERRUPTED" }, { status: "NOT_RUN" }] });
    const { runId: late } = await start([people.Clear!]);
    await db.screeningRun.update({ where: { id: late }, data: { createdAt: new Date(Date.now() - 2 * 3_600_000) } });
    await runScreeningQueue();
    expect(await runOf(late)).toMatchObject({ status: "FAILED", creditsUsed: 0 });
    expect(site.count("authenticate")).toBe(0);
  });

  it("a paid search whose result can't be saved is said to have no result, and its credit is counted", async () => {
    await useSite();
    const { runId } = await start(["company", people.Clear!]);
    failSaving.on = true;
    await runScreeningQueue().finally(() => (failSaving.on = false));
    expect(site.count("search")).toBe(1);
    expect(await runOf(runId)).toMatchObject({ status: "FAILED", creditsUsed: 1, checks: [{ status: "ERROR", errorCode: "UNEXPECTED_ERROR" }, { status: "NOT_RUN", submittedAt: null }] });
    expect((await overview()).company.failure).toMatchObject({ isSearched: true });
    expect(await db.document.count({ where: { companyId } })).toBe(0);
  });

  it("two workers never search the same names twice, and a worker that lost its run saves nothing", async () => {
    await useSite({ searchDelayMs: 1_500 });
    const { runId } = await start([people.Clear!]);
    const work = Promise.all([runScreeningQueue(), runScreeningQueue()]);
    await vi.waitFor(() => expect(site.count("search")).toBe(1), { timeout: 60_000, interval: 50 });
    await db.screeningRun.update({ where: { id: runId }, data: { claimToken: "another" } });
    await work;
    expect(site.count("search")).toBe(1);
    expect(await listContactScreenings(admin, { contactId: people.Clear! })).toEqual([]);
    expect(await db.document.count({ where: { companyId } })).toBe(0);
    expect(await db.storedFile.count({ where: { workspaceId: staff.workspaceId, documents: { none: {} } } })).toBe(0);
  });

  it("from a contact it files the report with them, and a merge takes the check along", async () => {
    await useSite();
    await start([people.Match!], admin, { contactId: people.Match! });
    await runScreeningQueue();
    expect(await db.document.findFirst({ where: { contactLinks: { some: { contactId: people.Match! } } } })).toMatchObject({ companyId: null });
    await mergeContacts(admin, { masterContactId: people.Clear!, sourceContactIds: [people.Match!], idempotencyKey: "sentroweb-merge", matchingReasons: [] });
    expect(await listContactScreenings(admin, { contactId: people.Clear! })).toMatchObject([{ outcome: "POSSIBLE_MATCH", sentroweb: { matchCount: 3 } }]);
    expect((await overview()).contacts!.get(people.Clear!)).toMatchObject({ status: "Possible match" });
  });
});

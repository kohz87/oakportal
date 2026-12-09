import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// A global sign-in key of this file's own, as microsoft-sign-in.test.ts does, so files running side by side cannot move each other's counts.
const own = vi.hoisted(() => ({ key: "sign-in:global:test-ms-rev-" + Math.random().toString(36).slice(2) }));
vi.mock("@/lib/auth/rate-limit/limits", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/rate-limit/limits")>()),
  GLOBAL_SIGN_IN_KEY: own.key,
}));
import { GLOBAL_SIGN_IN_KEY } from "@/lib/auth/rate-limit/limits";
import { createSession } from "@/lib/auth/create-session";
import { loadSessionByToken } from "@/lib/auth/load-session-by-token";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { switchWorkspace } from "@/lib/workspace/switch-workspace";
import { unlinkMicrosoftAccount } from "@/server/admin-identity/unlink-microsoft-account";
import { clearSignInCache } from "./helpers/microsoft/clear-sign-in-cache";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { upsertConnector } from "@/server/connectors/upsert-connector";
import { setConnectorDefault } from "@/server/connectors/set-connector-default";
import { setConnectorEnabled } from "@/server/connectors/set-connector-enabled";
import { loadSignInWorkspaces } from "@/server/auth/microsoft/load-sign-in-workspaces";
import { loadSignInConnector } from "@/server/auth/microsoft/load-sign-in-connector";
import { microsoftSignInAvailable } from "@/server/auth/microsoft/microsoft-sign-in-available";
import { MS_FLOW_COOKIE } from "@/server/auth/microsoft/microsoft-constants";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import type { FakeGraph } from "../helpers/fake-graph/create-fake-graph";
import { addSignInConnector } from "./helpers/microsoft/add-sign-in-connector";
import { beginSignIn } from "./helpers/microsoft/begin-sign-in";
import { callBack } from "./helpers/microsoft/call-back";
import { holdSignInLock } from "./helpers/microsoft/hold-sign-in-lock";
import { makeSigningKey, type SigningKey } from "./helpers/microsoft/make-signing-key";
import { mintIdToken } from "./helpers/microsoft/mint-id-token";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const HOST = "localhost:3100";
const CLIENT_ID = "11111111-1111-4111-8111-111111111111";
const TIMEOUT = 30_000;
// Waiting for the sign-in lock (another file holds it for all its tests) counts against the first hook.
const LOCK_WAIT_TIMEOUT = 180_000;
const SWITCH_REFUSAL = "Sign in with your password to open that workspace.";

let key: SigningKey;
let tenantId: string;
let workspaceId: string;
let fake: FakeGraph;
let releaseLock: () => Promise<void>;
const workspaces: string[] = [];

async function makeStaff(inWorkspace: string = workspaceId) {
  const user = await makeUser({ name: "Alice Tan" });
  const email = "alice-" + uniqueSuffix() + "@firm.example";
  const updated = await db.user.update({ where: { id: user.id }, data: { email } });
  const role = await makeRole(inWorkspace, [["companies", "READ"]]);
  await makeMembership(user.id, inWorkspace, role.id);
  return { ...updated, roleId: role.id };
}

// Start, then the callback with a good id_token carrying the nonce from the start. `mutate` runs between the two (a setting changing mid-way).
async function signInWithMicrosoft(email: string, options: { mutate?: () => Promise<void>; query?: Record<string, string> } = {}) {
  const begun = await beginSignIn(HOST);
  await options.mutate?.();
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: "https://login.microsoftonline.com/" + tenantId + "/v2.0", aud: CLIENT_ID, tid: tenantId, oid: randomUUID(), nonce: begun.nonce, preferred_username: email, iat: now, exp: now + 3600 };
  fake.tokenReply = { json: { id_token: await mintIdToken(key, claims), token_type: "Bearer" } };
  const response = await callBack(HOST, options.query ?? { code: "made-up-code-1", state: begun.state }, begun.cookie);
  return { begun, response, token: response.cookies.get("op_session")?.value };
}

const refusalRows = (reason: string) => db.auditLog.findMany({ where: { workspaceId, action: "SIGN_IN_FAILED", summary: { contains: reason } } });

beforeAll(async () => {
  releaseLock = await holdSignInLock();
  for (const old of await db.workspace.findMany({ where: { slug: { startsWith: "test-ms-rev" } }, select: { id: true } })) await deleteTestWorkspace(db, old.id);
  key = await makeSigningKey("test-kid-rev");
  workspaceId = (await makeWorkspace("ms-rev")).id;
  workspaces.push(workspaceId);
}, LOCK_WAIT_TIMEOUT);

afterAll(async () => {
  await db.connector.deleteMany({ where: { workspaceId: { in: workspaces } } });
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.authAttempt.deleteMany({ where: { key: own.key } });
  await releaseLock();
}, TIMEOUT);

beforeEach(async () => {
  vi.stubEnv("APP_URL", "http://localhost:3100");
  tenantId = randomUUID();
  clearSignInCache();
  await db.connector.deleteMany({ where: { workspaceId: { in: workspaces } } });
  await addSignInConnector(workspaceId, tenantId, CLIENT_ID);
  await db.authAttempt.deleteMany({ where: { key: GLOBAL_SIGN_IN_KEY } });
  fake = installFakeGraph();
  fake.on("GET", "https://login.microsoftonline.com/:tenant/discovery/v2.0/keys", { json: { keys: [key.jwk] } });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  expectAllScripted();
});

describe("Microsoft sign-in picks the workspace's one connector like every other feature", () => {
  it("does not switch sign-in on through a second enabled connector when the default one has it off", async () => {
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, randomUUID(), CLIENT_ID, false, true); // the default: sign-in off
    await addSignInConnector(workspaceId, tenantId, CLIENT_ID, true, false); // not the default: sign-in on, never used by anything else
    expect(await loadSignInConnector()).toMatchObject({ ok: false, reason: "off" });
    expect(await microsoftSignInAvailable(new Headers({ host: HOST }))).toBe(false);
    expect((await beginSignIn(HOST)).response.headers.get("location")).toMatch(/\/login\?ms=failed$/);
  }, TIMEOUT);

  it("takes the secret of the connector with the lowest id, however recently another one was saved or tested", async () => {
    const other = (await makeWorkspace("ms-rev-b")).id;
    workspaces.push(other);
    const secretOf = (name: string) => "made-up-secret-" + name;
    const add = (ws: string, name: string) => db.connector.create({
      data: { workspaceId: ws, type: "SHAREPOINT", name, provider: "microsoft365", status: "ENABLED", configEncrypted: encryptText(JSON.stringify({ tenantId, clientId: CLIENT_ID, clientSecret: secretOf(name), signInEnabled: true })) },
    });
    await db.connector.deleteMany({ where: { workspaceId } });
    const made = [await add(workspaceId, "one"), await add(other, "two")].sort((a, b) => (a.id < b.id ? -1 : 1));
    const lowest = made[0]!;
    const before = await loadSignInConnector();
    expect(before.ok && before.connector.clientSecret === secretOf(lowest.name)).toBe(true);
    await db.connector.update({ where: { id: made[1]!.id }, data: { name: made[1]!.name } }); // saving or testing the other one moves its updatedAt
    const after = await loadSignInConnector();
    expect(after.ok && after.connector.clientSecret === secretOf(lowest.name)).toBe(true);
  }, TIMEOUT);
});

describe("A session opened with Microsoft is refused once Microsoft sign-in no longer applies", () => {
  async function microsoftSession() {
    const user = await makeStaff();
    const result = await signInWithMicrosoft(user.email);
    expect(result.token).toBeTruthy();
    expect((await loadSessionByToken(result.token))?.viaMicrosoft).toBe(true);
    const password = await createSession({ userId: user.id, workspaceId, remember: false });
    return { user, token: result.token, password };
  }

  it("when the switch is turned off, while a password session of the same person still loads", async () => {
    const { token, password } = await microsoftSession();
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, tenantId, CLIENT_ID, false);
    clearSignInCache();
    expect(await loadSessionByToken(token)).toBeNull();
    expect((await loadSessionByToken(password))?.viaMicrosoft).toBe(false);
  }, TIMEOUT);

  it("when the connector is switched off", async () => {
    const { token, password } = await microsoftSession();
    await db.connector.updateMany({ where: { workspaceId }, data: { status: "DISABLED" } });
    clearSignInCache();
    expect(await loadSessionByToken(token)).toBeNull();
    expect(await loadSessionByToken(password)).not.toBeNull();
  }, TIMEOUT);

  it("when the person's Microsoft account is unlinked", async () => {
    const { user, token, password } = await microsoftSession();
    const admin = await makeUser({ name: "Admin" });
    const adminRole = await makeRole(workspaceId, [["users", "UPDATE"], ["companies", "READ"]]);
    await makeMembership(admin.id, workspaceId, adminRole.id);
    await unlinkMicrosoftAccount(personCtx(admin.id, workspaceId, adminRole.id), { userId: user.id });
    expect(await loadSessionByToken(token)).toBeNull();
    expect(await loadSessionByToken(password)).not.toBeNull();
  }, TIMEOUT);

  it("keeps working while sign-in stays on", async () => {
    const { token } = await microsoftSession();
    expect(await loadSessionByToken(token)).not.toBeNull();
  }, TIMEOUT);

  it("is not refused for want of a fresh look when another workspace switched sign-in on after this process last looked", async () => {
    const first = await microsoftSession();
    expect(await loadSessionByToken(first.token)).not.toBeNull(); // the kept answer now lists this workspace only
    const other = (await makeWorkspace("ms-rev-d")).id;
    workspaces.push(other);
    await addSignInConnector(other, tenantId, CLIENT_ID); // the same tenant and client, switched on just now
    const carol = await makeStaff(other);
    const result = await signInWithMicrosoft(carol.email);
    expect(result.token).toBeTruthy();
    expect(await loadSessionByToken(result.token)).not.toBeNull(); // no clearSignInCache(): the kept answer is stale
  }, TIMEOUT);

  it("reads the sign-in settings again once 30 seconds have passed, and not before", async () => {
    clearSignInCache();
    const t = 5_000_000;
    expect(await loadSignInWorkspaces(t)).toEqual([workspaceId]);
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, tenantId, CLIENT_ID, false);
    expect(await loadSignInWorkspaces(t + 29_000)).toEqual([workspaceId]);
    expect(await loadSignInWorkspaces(t + 30_001)).toEqual([]);
  }, TIMEOUT);
});

describe("Saving sign-in on while another workspace has it on", () => {
  it("is refused with a different tenant, and accepted with the same one", async () => {
    const other = (await makeWorkspace("ms-rev-e")).id;
    workspaces.push(other);
    const ctx = makeSystemCtx(other, "Connector test runner", ["connectors:read", "connectors:create", "connectors:update"]);
    const values = (tenant: string) => ({ tenantId: tenant, clientId: CLIENT_ID, clientSecret: "made-up-secret-for-save", signInEnabled: true });
    await expect(upsertConnector(ctx, { type: "SHAREPOINT", values: values(randomUUID()) })).rejects.toMatchObject({ fieldErrors: { signInEnabled: [expect.stringContaining("same")] } });
    expect(await db.connector.count({ where: { workspaceId: other } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: other, action: { startsWith: "CONNECTOR_" } } })).toBe(0);
    await expect(upsertConnector(ctx, { type: "SHAREPOINT", values: values(tenantId) })).resolves.toBeDefined();
  }, TIMEOUT);
});

describe("Switching a connector on, or making it the default, while another workspace has sign-in on", () => {
  const runnerCtx = (ws: string) => makeSystemCtx(ws, "Connector test runner", ["connectors:read", "connectors:create", "connectors:update"]);
  const SAME_TENANT_REFUSAL = { fieldErrors: { signInEnabled: [expect.stringContaining("same")] } };
  const audits = (ws: string) => db.auditLog.count({ where: { workspaceId: ws, action: { startsWith: "CONNECTOR_" } } });

  it("refuses to switch on a connector with another tenant, and leaves it off", async () => {
    const other = (await makeWorkspace("ms-rev-f")).id;
    workspaces.push(other);
    const off = await addSignInConnector(other, randomUUID(), CLIENT_ID);
    await db.connector.update({ where: { id: off }, data: { status: "DISABLED" } });
    const written = await audits(other);
    await expect(setConnectorEnabled(runnerCtx(other), { connectorId: off, enabled: true })).rejects.toMatchObject(SAME_TENANT_REFUSAL);
    expect((await db.connector.findUniqueOrThrow({ where: { id: off } })).status).toBe("DISABLED");
    expect(await audits(other)).toBe(written);
  }, TIMEOUT);

  it("refuses to make a second connector with another tenant the default, and keeps the old default", async () => {
    const other = (await makeWorkspace("ms-rev-g")).id;
    workspaces.push(other);
    const current = await addSignInConnector(other, tenantId, CLIENT_ID, false, true); // the default, sign-in off
    const candidate = await addSignInConnector(other, randomUUID(), CLIENT_ID); // enabled, not the default, sign-in on with another tenant
    const written = await audits(other);
    await expect(setConnectorDefault(runnerCtx(other), { connectorId: candidate })).rejects.toMatchObject(SAME_TENANT_REFUSAL);
    expect(await audits(other)).toBe(written);
    expect((await db.connector.findUniqueOrThrow({ where: { id: current } })).isDefault).toBe(true);
    expect((await db.connector.findUniqueOrThrow({ where: { id: candidate } })).isDefault).toBe(false);
  }, TIMEOUT);

  it("lets a connector with the same tenant be switched on", async () => {
    const other = (await makeWorkspace("ms-rev-h")).id;
    workspaces.push(other);
    const same = await addSignInConnector(other, tenantId, CLIENT_ID);
    await db.connector.update({ where: { id: same }, data: { status: "DISABLED" } });
    await expect(setConnectorEnabled(runnerCtx(other), { connectorId: same, enabled: true })).resolves.toBeDefined();
  }, TIMEOUT);

  it("(a) refuses to switch off the default connector when the one left would sign in with another tenant, and changes nothing", async () => {
    const other = (await makeWorkspace("ms-rev-j")).id;
    workspaces.push(other);
    const first = await addSignInConnector(other, randomUUID(), CLIENT_ID, false, true); // the default, sign-in off: the workspace's sign-in entry is none
    await addSignInConnector(other, randomUUID(), CLIENT_ID); // enabled, not the default, sign-in on with another tenant: unused while the default is on
    const written = await audits(other);
    await expect(setConnectorEnabled(runnerCtx(other), { connectorId: first, enabled: false })).rejects.toMatchObject(SAME_TENANT_REFUSAL);
    const kept = await db.connector.findUniqueOrThrow({ where: { id: first } });
    expect([kept.status, kept.isDefault]).toEqual(["ENABLED", true]);
    expect((await loadSignInConnector()).ok).toBe(true);
    expect(await audits(other)).toBe(written);
  }, TIMEOUT);

  it("(b) lets a second connector with another tenant be switched on when the workspace's default (which matches) stays the one sign-in uses", async () => {
    const other = (await makeWorkspace("ms-rev-k")).id;
    workspaces.push(other);
    await addSignInConnector(other, tenantId, CLIENT_ID, true, true); // the default, same tenant as the first workspace
    const second = await addSignInConnector(other, randomUUID(), CLIENT_ID);
    await db.connector.update({ where: { id: second }, data: { status: "DISABLED" } });
    await expect(setConnectorEnabled(runnerCtx(other), { connectorId: second, enabled: true })).resolves.toBeDefined();
    expect((await loadSignInConnector()).ok).toBe(true);
  }, TIMEOUT);

  it("saves a second connector with another tenant while the default is the one sign-in uses, and refuses it once it is the only one left", async () => {
    const other = (await makeWorkspace("ms-rev-l")).id;
    workspaces.push(other);
    const first = await addSignInConnector(other, tenantId, CLIENT_ID, false, true);
    const second = await addSignInConnector(other, randomUUID(), CLIENT_ID, false);
    const values = { tenantId: randomUUID(), clientId: CLIENT_ID, clientSecret: "made-up-secret-for-save", signInEnabled: true };
    await expect(upsertConnector(runnerCtx(other), { id: second, type: "SHAREPOINT", values })).resolves.toBeDefined();
    await expect(setConnectorEnabled(runnerCtx(other), { connectorId: first, enabled: false })).rejects.toMatchObject(SAME_TENANT_REFUSAL);
  }, TIMEOUT);

  it("compares another workspace by the one connector its sign-in uses, not by every enabled connector", async () => {
    const other = (await makeWorkspace("ms-rev-n")).id;
    workspaces.push(other);
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, tenantId, CLIENT_ID, true, true); // the default: what sign-in uses there
    await addSignInConnector(workspaceId, randomUUID(), CLIENT_ID); // enabled, sign-in on, another tenant, but never used while the default is on
    const values = { tenantId, clientId: CLIENT_ID, clientSecret: "made-up-secret-for-save", signInEnabled: true };
    await expect(upsertConnector(runnerCtx(other), { type: "SHAREPOINT", values })).resolves.toBeDefined();
  }, TIMEOUT);

  it("leaves other connector types alone: an AI connector can be made the default whatever the Microsoft 365 setup is", async () => {
    const other = (await makeWorkspace("ms-rev-o")).id;
    workspaces.push(other);
    await addSignInConnector(other, randomUUID(), CLIENT_ID); // sign-in on with another tenant than the first workspace
    const ai = await upsertConnector(runnerCtx(other), { type: "AI", values: { provider: "openrouter", apiKey: "made-up-key", defaultModel: "made-up/model" } });
    await expect(setConnectorDefault(runnerCtx(other), { connectorId: ai.id })).resolves.toMatchObject({ isDefault: true });
  }, TIMEOUT);

  it("compares tenant and client IDs without regard to upper or lower case", async () => {
    const other = (await makeWorkspace("ms-rev-m")).id;
    workspaces.push(other);
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, tenantId, "client-abc-made-up");
    const values = { tenantId: tenantId.toUpperCase(), clientId: "CLIENT-ABC-MADE-UP", clientSecret: "made-up-secret-for-save", signInEnabled: true };
    await expect(upsertConnector(runnerCtx(other), { type: "SHAREPOINT", values })).resolves.toBeDefined();
    // And the other way round: the first workspace holds them in upper case, this one saves them in lower case.
    await db.connector.deleteMany({ where: { workspaceId } });
    await db.connector.deleteMany({ where: { workspaceId: other } });
    await addSignInConnector(workspaceId, tenantId.toUpperCase(), "CLIENT-ABC-MADE-UP");
    await expect(upsertConnector(runnerCtx(other), { type: "SHAREPOINT", values: { ...values, tenantId, clientId: "client-abc-made-up" } })).resolves.toBeDefined();
  }, TIMEOUT);

  it("does not count another workspace's old connector that sign-in itself treats as off (tenant is not a GUID)", async () => {
    const other = (await makeWorkspace("ms-rev-i")).id;
    workspaces.push(other);
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, "firm.example", CLIENT_ID); // saved before the GUID check: sign-in treats it as off
    const values = { tenantId: randomUUID(), clientId: CLIENT_ID, clientSecret: "made-up-secret-for-save", signInEnabled: true };
    await expect(upsertConnector(runnerCtx(other), { type: "SHAREPOINT", values })).resolves.toBeDefined();
  }, TIMEOUT);
});

describe("Switching workspace with a Microsoft session", () => {
  it("refuses a workspace that never switched sign-in on and leaves the session where it was; a password session may go there", async () => {
    const user = await makeStaff();
    const other = (await makeWorkspace("ms-rev-c")).id;
    workspaces.push(other);
    await makeMembership(user.id, other, (await makeRole(other, [["companies", "READ"]])).id);
    const microsoft = await signInWithMicrosoft(user.email);
    const loaded = await loadSessionByToken(microsoft.token);
    expect(loaded?.viaMicrosoft).toBe(true);
    const input = { userId: user.id, sessionId: loaded!.session.id, targetWorkspaceId: other };
    await expect(switchWorkspace({ ...input, viaMicrosoft: true })).rejects.toThrow(SWITCH_REFUSAL);
    expect((await db.session.findUniqueOrThrow({ where: { id: input.sessionId } })).workspaceId).toBe(workspaceId);
    await expect(switchWorkspace({ ...input, viaMicrosoft: false })).resolves.toMatchObject({ workspaceId: other });
    expect((await db.session.findUniqueOrThrow({ where: { id: input.sessionId } })).workspaceId).toBe(other);
    await expect(switchWorkspace({ userId: user.id, sessionId: "no-such-session", targetWorkspaceId: other, viaMicrosoft: true })).rejects.toBeInstanceOf(PermissionError);
  }, TIMEOUT);
});

describe("Microsoft sign-in on the public surface", () => {
  it("answers 404 from both routes, even when called directly, and makes no session and no audit row", async () => {
    vi.stubEnv("APP_SURFACE", "public");
    const sessions = await db.session.count({ where: { workspaceId } });
    const audits = await db.auditLog.count({ where: { workspaceId } });
    const begun = await beginSignIn(HOST);
    expect(begun.response.status).toBe(404);
    expect(begun.cookie).toBe("");
    const callback = await callBack(HOST, { code: "x", state: "y" }, "");
    expect(callback.status).toBe(404);
    expect(callback.cookies.get("op_session")).toBeUndefined();
    expect(await db.session.count({ where: { workspaceId } })).toBe(sessions);
    expect(await db.auditLog.count({ where: { workspaceId } })).toBe(audits);
  }, TIMEOUT);
});

describe("Microsoft sign-in callback refusals", () => {
  const tokenCalls = () => fake.requests.filter((r) => r.url.includes("/oauth2/v2.0/token")).length;
  const expectFailed = (response: Awaited<ReturnType<typeof callBack>>) => {
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toMatch(/\/login\?ms=failed$/);
    expect(response.cookies.get(MS_FLOW_COOKIE)?.value).toBe("");
    expect(response.cookies.get("op_session")?.value).toBeUndefined();
  };
  const replaceConnector = async (tenant: string, signInEnabled: boolean) => {
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, tenant, CLIENT_ID, signInEnabled);
  };

  it("refuses a callback when sign-in was switched off after the start: no audit row, no session, Microsoft not called", async () => {
    const user = await makeStaff();
    const begun = await beginSignIn(HOST);
    await replaceConnector(tenantId, false);
    const response = await callBack(HOST, { code: "made-up-code-1", state: begun.state }, begun.cookie);
    expectFailed(response);
    expect(await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } })).toBe(0);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    expect(tokenCalls()).toBe(0);
  }, TIMEOUT);

  it("refuses a callback that carries an error from Microsoft, writes one audit row, and does not call Microsoft", async () => {
    const begun = await beginSignIn(HOST);
    const before = (await refusalRows("Microsoft returned an error")).length;
    expectFailed(await callBack(HOST, { error: "access_denied", error_description: "made-up text", state: begun.state }, begun.cookie));
    const rows = await refusalRows("Microsoft returned an error");
    expect(rows.length).toBe(before + 1);
    expect(JSON.stringify(rows)).not.toContain("made-up text");
    expect(tokenCalls()).toBe(0);
  }, TIMEOUT);

  it("refuses when the settings changed between the start and the callback", async () => {
    const user = await makeStaff();
    const begun = await beginSignIn(HOST);
    await replaceConnector(randomUUID(), true); // another tenant now
    const before = (await refusalRows("settings changed during sign-in")).length;
    expectFailed(await callBack(HOST, { code: "made-up-code-1", state: begun.state }, begun.cookie));
    expect((await refusalRows("settings changed during sign-in")).length).toBe(before + 1);
    expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    expect(tokenCalls()).toBe(0);
  }, TIMEOUT);

  it("refuses a flow cookie that was tampered with, and one older than ten minutes", async () => {
    const begun = await beginSignIn(HOST);
    const before = (await refusalRows("state or cookie did not match")).length;
    const tampered = begun.cookie.slice(0, -2) + (begun.cookie.endsWith("AA") ? "BB" : "AA");
    expectFailed(await callBack(HOST, { code: "made-up-code-1", state: begun.state }, tampered));
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 11 * 60_000);
    expectFailed(await callBack(HOST, { code: "made-up-code-1", state: begun.state }, begun.cookie));
    vi.useRealTimers();
    expect((await refusalRows("state or cookie did not match")).length).toBe(before + 2);
    expect(tokenCalls()).toBe(0);
  }, TIMEOUT);
});

import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// This file gets a global sign-in key of its own (as sign-in-global-limit.test.ts does), so files running in parallel cannot move its counts
// and the 100 rows the limit test adds are not left in the real key.
const own = vi.hoisted(() => ({ key: "sign-in:global:test-ms-" + Math.random().toString(36).slice(2) }));
vi.mock("@/lib/auth/rate-limit/limits", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/rate-limit/limits")>()),
  GLOBAL_SIGN_IN_KEY: own.key,
}));
// Lets one test make the first link lose a race it cannot lose for real in one process; every other call goes to the real function.
const link = vi.hoisted(() => ({ lose: false }));
vi.mock("@/server/auth/microsoft/link-microsoft-account", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/auth/microsoft/link-microsoft-account")>();
  return { linkMicrosoftAccount: (...args: Parameters<typeof real.linkMicrosoftAccount>) => (link.lose ? Promise.resolve(false) : real.linkMicrosoftAccount(...args)) };
});
import { GLOBAL_SIGN_IN_KEY, SIGN_IN_PER_ACCOUNT, microsoftSignInKey, signInKey } from "@/lib/auth/rate-limit/limits";
import { db } from "@/lib/db/client";
import { logger } from "@/lib/log/logger";
import { createSession } from "@/lib/auth/create-session";
import { loadSessionByToken } from "@/lib/auth/load-session-by-token";
import { clearSignInCache } from "./helpers/microsoft/clear-sign-in-cache";
import { assertMicrosoftMayEnter } from "@/server/auth/microsoft/assert-microsoft-may-enter";
import { linkMicrosoftAccount } from "@/server/auth/microsoft/link-microsoft-account";
import { MS_FLOW_COOKIE } from "@/server/auth/microsoft/microsoft-constants";
import { pkceChallengeOf } from "@/server/auth/microsoft/pkce-challenge-of";
import type { JWTPayload } from "jose";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import type { FakeGraph } from "../helpers/fake-graph/create-fake-graph";
import { addSignInConnector, MADE_UP_SECRET } from "./helpers/microsoft/add-sign-in-connector";
import { beginSignIn } from "./helpers/microsoft/begin-sign-in";
import { callBack } from "./helpers/microsoft/call-back";
import { makeSigningKey, type SigningKey } from "./helpers/microsoft/make-signing-key";
import { mintForgedAlgIdToken } from "./helpers/microsoft/mint-forged-alg-id-token";
import { holdSignInLock } from "./helpers/microsoft/hold-sign-in-lock";
import { mintIdToken } from "./helpers/microsoft/mint-id-token";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const HOST = "localhost:3100";
const CLIENT_ID = "11111111-1111-4111-8111-111111111111";
const TIMEOUT = 30_000;
// Waiting for the sign-in lock (another file holds it for all its tests) counts against the first hook.
const LOCK_WAIT_TIMEOUT = 180_000;

let key: SigningKey;
let tenantId: string;
let workspaceId: string;
let fake: FakeGraph;
const workspaces: string[] = [];
let releaseLock: () => Promise<void>;

async function makeStaff(options: { status?: "ACTIVE" | "DISABLED"; oid?: string } = {}) {
  const user = await makeUser({ status: options.status, name: "Alice Tan" });
  const email = "alice-" + uniqueSuffix() + "@firm.example";
  const updated = await db.user.update({ where: { id: user.id }, data: { email, microsoftOid: options.oid ?? null } });
  const role = await makeRole(workspaceId, [["companies", "READ"]]);
  await makeMembership(user.id, workspaceId, role.id);
  return updated;
}

type Overrides = {
  claims?: Record<string, unknown>;
  state?: string;
  withCookie?: boolean;
  /** Makes the id_token another way (a forged one). */
  mint?: (claims: JWTPayload) => Promise<string>;
  tokenReply?: FakeGraph["tokenReply"];
};

// One whole try: start, then the callback with an id_token carrying the nonce from the start (unless overridden).
async function tryOnce(email: string, oid: string, overrides: Overrides = {}) {
  const begun = await beginSignIn(HOST);
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://login.microsoftonline.com/" + tenantId + "/v2.0",
    aud: CLIENT_ID,
    tid: tenantId,
    oid,
    nonce: begun.nonce,
    preferred_username: email,
    iat: now,
    exp: now + 3600,
    ...overrides.claims,
  };
  const idToken = await (overrides.mint ?? ((c: JWTPayload) => mintIdToken(key, c)))(claims);
  fake.tokenReply = overrides.tokenReply ?? { json: { id_token: idToken, token_type: "Bearer" } };
  const response = await callBack(HOST, { code: "made-up-code-1", state: overrides.state ?? begun.state }, overrides.withCookie === false ? "" : begun.cookie);
  return { begun, response, idToken };
}

const refusalRows = (reason: string, where: object = {}) => db.auditLog.findMany({ where: { workspaceId, action: "SIGN_IN_FAILED", summary: { contains: reason }, ...where } });

// One try that must be refused for `reason`: the same fixed message, no session, the flow cookie cleared, exactly one new audit row for it
// (counted before and after, so an earlier case's row cannot stand in), and no token, code or secret in it.
async function tryRefused(email: string, oid: string, reason: string, userId?: string, overrides: Overrides = {}) {
  const before = (await refusalRows(reason)).length;
  const result = await tryOnce(email, oid, overrides);
  expect(result.response.status).toBe(303);
  expect(result.response.headers.get("location")).toMatch(/\/login\?ms=failed$/);
  expect(result.response.cookies.get(MS_FLOW_COOKIE)?.value).toBe("");
  expect(result.response.cookies.get("op_session")?.value).toBeUndefined();
  const rows = await refusalRows(reason);
  expect(rows.length).toBe(before + 1);
  for (const row of rows) {
    const text = JSON.stringify(row);
    expect([result.idToken, "made-up-code-1", MADE_UP_SECRET].some((secret) => text.includes(secret))).toBe(false);
  }
  if (userId) expect(await db.session.count({ where: { userId } })).toBe(0);
  return result;
}

beforeAll(async () => {
  releaseLock = await holdSignInLock();
  // A connector with sign-in on, left by a run that was killed, would make every try here a "mismatch".
  for (const old of await db.workspace.findMany({ where: { slug: { startsWith: "test-ms-signin" } }, select: { id: true } })) await deleteTestWorkspace(db, old.id);
  key = await makeSigningKey("test-kid-1");
  workspaceId = (await makeWorkspace("ms-signin")).id;
  workspaces.push(workspaceId);
}, LOCK_WAIT_TIMEOUT);

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.authAttempt.deleteMany({ where: { key: own.key } });
  await releaseLock();
}, TIMEOUT);

beforeEach(async () => {
  vi.stubEnv("APP_URL", "http://localhost:3100");
  tenantId = randomUUID();
  clearSignInCache();
  // Every workspace this file made, so one test's sign-in connector cannot make the next one a "mismatch".
  await db.connector.deleteMany({ where: { workspaceId: { in: workspaces } } });
  await addSignInConnector(workspaceId, tenantId, CLIENT_ID);
  await db.authAttempt.deleteMany({ where: { key: GLOBAL_SIGN_IN_KEY } });
  fake = installFakeGraph();
  fake.on("GET", "https://login.microsoftonline.com/:tenant/discovery/v2.0/keys", { json: { keys: [key.jwk] } });
});

afterEach(() => {
  vi.unstubAllEnvs();
  expectAllScripted();
});

describe("Microsoft sign-in start", () => {
  it("sends the person to the tenant's authorize address with state, nonce and an S256 challenge, and sets a callback-only flow cookie", async () => {
    const begun = await beginSignIn(HOST, "/companies");
    expect(begun.response.status).toBe(303);
    const url = begun.location as URL;
    expect(url.origin + url.pathname).toBe("https://login.microsoftonline.com/" + tenantId + "/oauth2/v2.0/authorize");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: CLIENT_ID,
      response_type: "code",
      redirect_uri: "http://localhost:3100/auth/microsoft/callback",
      scope: "openid profile email",
      code_challenge_method: "S256",
      prompt: "select_account",
    });
    expect(url.searchParams.get("response_mode")).toBeNull();
    expect(begun.state.length).toBeGreaterThan(20);
    expect(begun.nonce.length).toBeGreaterThan(20);
    const set = begun.response.cookies.get(MS_FLOW_COOKIE);
    expect(set).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/auth/microsoft/callback", maxAge: 600 });
  });

  it("refuses plain http on a host that is not localhost, and allows https and localhost", async () => {
    vi.stubEnv("APP_URL", "http://staff.firm.example");
    const refused = await beginSignIn("staff.firm.example");
    expect(refused.response.headers.get("location")).toMatch(/\/login\?ms=https$/);
    expect(refused.cookie).toBe("");
    // Start takes no rate slot, so a refusal there is only logged: a loop of requests cannot fill the audit log.
    expect(await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } })).toBe(0);

    vi.stubEnv("APP_URL", "https://staff.firm.example");
    const secure = await beginSignIn("staff.firm.example");
    expect((secure.location as URL).searchParams.get("redirect_uri")).toBe("https://staff.firm.example/auth/microsoft/callback");
    expect(secure.response.cookies.get(MS_FLOW_COOKIE)?.secure).toBe(true);

    vi.stubEnv("APP_URL", "http://127.0.0.1:3100");
    expect((await beginSignIn("127.0.0.1:3100")).cookie).not.toBe("");
  }, TIMEOUT);

  it("treats a connector saved with sign-in on and a tenant that is not a GUID as off, and logs why", async () => {
    await db.connector.deleteMany({ where: { workspaceId } });
    await addSignInConnector(workspaceId, "firm.onmicrosoft.com", CLIENT_ID);
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    try {
      const begun = await beginSignIn(HOST);
      expect(begun.response.headers.get("location")).toMatch(/\/login\?ms=failed$/);
      expect(JSON.stringify(warn.mock.calls)).toContain("not a GUID");
    } finally {
      warn.mockRestore();
    }
  });

  it("refuses a request whose host is not the site's own address", async () => {
    const begun = await beginSignIn("evil.example");
    expect(begun.response.headers.get("location")).toMatch(/\/login\?ms=https$/);
    expect(await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } })).toBe(0);
  });

  it("refuses when two workspaces use different tenants, and when sign-in is off", async () => {
    const other = (await makeWorkspace("ms-signin-other")).id;
    workspaces.push(other);
    await addSignInConnector(other, randomUUID(), CLIENT_ID);
    expect((await beginSignIn(HOST)).response.headers.get("location")).toMatch(/\/login\?ms=setup$/);
    expect((await callBack(HOST, { code: "x", state: "y" }, "")).headers.get("location")).toMatch(/\/login\?ms=setup$/);
    expect(await db.auditLog.count({ where: { workspaceId: { in: [workspaceId, other] }, action: "SIGN_IN_FAILED" } })).toBe(0);
    await db.connector.deleteMany({ where: { workspaceId: { in: [workspaceId, other] } } });
    await addSignInConnector(workspaceId, tenantId, CLIENT_ID, false);
    expect((await beginSignIn(HOST)).response.headers.get("location")).toMatch(/\/login\?ms=failed$/);
  }, TIMEOUT);
});

describe("Microsoft sign-in callback", () => {
  it("signs in an existing active member, links the account id on the first sign-in, and does what a password sign-in does", async () => {
    const user = await makeStaff();
    const oid = randomUUID();
    const result = await tryOnce(user.email, oid);
    expect(result.response.status).toBe(303);
    expect(result.response.headers.get("location")).toBe("http://localhost:3100/");
    expect(result.response.cookies.get("op_session")?.value).toBeTruthy();
    expect(result.response.cookies.get(MS_FLOW_COOKIE)?.value).toBe("");
    const after = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(after.microsoftOid).toBe(oid);
    expect(after.lastLoginAt).not.toBeNull();
    expect(await db.session.count({ where: { userId: user.id, workspaceId } })).toBe(1);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "SIGN_IN", resourceId: user.id } });
    expect(audit.summary).toBe("Alice Tan signed in with Microsoft");
    expect(audit.after).toEqual({ method: "Microsoft" });
    expect(await db.auditLog.count({ where: { workspaceId, action: "MICROSOFT_ACCOUNT_LINKED", resourceId: user.id } })).toBe(1);
    // A sign-in that worked gives the global slot back.
    expect(await db.authAttempt.count({ where: { key: GLOBAL_SIGN_IN_KEY } })).toBe(0);
    // The code exchange carried the PKCE verifier for the challenge sent at the start, the same redirect URI, and the secret went to Microsoft's login host only.
    const exchange = fake.calls("POST", "/:tenant/oauth2/v2.0/token")[0];
    const body = Object.fromEntries(new URLSearchParams(String(exchange?.body)));
    expect(body.redirect_uri).toBe("http://localhost:3100/auth/microsoft/callback");
    expect(body.grant_type).toBe("authorization_code");
    expect(pkceChallengeOf(body.code_verifier as string)).toBe(result.begun.location?.searchParams.get("code_challenge"));
    expect(fake.secretHosts()).toEqual(["login.microsoftonline.com"]);
  }, TIMEOUT);

  it("finds the person by the stored account id on later sign-ins, even when their Microsoft name differs, and follows next", async () => {
    const oid = randomUUID();
    const user = await makeStaff({ oid });
    const begun = await beginSignIn(HOST, "/companies");
    const now = Math.floor(Date.now() / 1000);
    fake.tokenReply = { json: { id_token: await mintIdToken(key, { iss: "https://login.microsoftonline.com/" + tenantId + "/v2.0", aud: CLIENT_ID, tid: tenantId.toUpperCase(), oid, nonce: begun.nonce, iat: now, exp: now + 60 }) } };
    const response = await callBack(HOST, { code: "made-up-code-1", state: begun.state }, begun.cookie);
    expect(response.headers.get("location")).toBe("http://localhost:3100/companies");
    expect(await db.session.count({ where: { userId: user.id } })).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId, action: "MICROSOFT_ACCOUNT_LINKED", resourceId: user.id } })).toBe(0);
  }, TIMEOUT);

  it("refuses a wrong state and a missing cookie, without calling Microsoft", async () => {
    const user = await makeStaff();
    await tryRefused(user.email, randomUUID(), "state or cookie did not match", user.id, { state: "not-the-state" });
    await tryRefused(user.email, randomUUID(), "state or cookie did not match", user.id, { withCookie: false });
    expect(fake.calls("POST", "/:tenant/oauth2/v2.0/token")).toHaveLength(0);
    expect(await db.authAttempt.count({ where: { key: GLOBAL_SIGN_IN_KEY } })).toBe(2);
  }, TIMEOUT);

  it("refuses an id_token for another tenant, audience, issuer or nonce, or one that has expired", async () => {
    const user = await makeStaff();
    const iss = (tenant: string) => "https://login.microsoftonline.com/" + tenant + "/v2.0";
    const now = Math.floor(Date.now() / 1000);
    const bad: Record<string, unknown>[] = [
      { tid: randomUUID() },
      { aud: "22222222-2222-4222-8222-222222222222" },
      { iss: iss(randomUUID()) },
      { nonce: "another-nonce" },
      { iat: now - 7200, exp: now - 3600 },
    ];
    for (const claims of bad) {
      await tryRefused(user.email, randomUUID(), "code or id token refused", user.id, { claims });
    }
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).microsoftOid).toBeNull();
  }, TIMEOUT);

  it("accepts a token a few seconds past its expiry (clock skew)", async () => {
    const user = await makeStaff();
    const now = Math.floor(Date.now() / 1000);
    const near = await tryOnce(user.email, randomUUID(), { claims: { iat: now - 3600, exp: now - 20 } });
    expect(near.response.cookies.get("op_session")?.value).toBeTruthy();
  }, TIMEOUT);

  it("refuses an unknown person, an inactive one, and one already linked to another account id, and creates nobody", async () => {
    const nobody = "nobody-" + uniqueSuffix() + "@firm.example";
    const oid = randomUUID();
    await tryRefused(nobody, oid, "no matching staff member");
    // Nobody was created (not counted over the whole table: other test files make users at the same time).
    expect(await db.user.count({ where: { OR: [{ email: nobody }, { microsoftOid: oid }] } })).toBe(0);

    const inactive = await makeStaff({ status: "DISABLED" });
    await tryRefused(inactive.email, randomUUID(), "staff member is not active", inactive.id);

    const linked = await makeStaff({ oid: randomUUID() });
    await tryRefused(linked.email, randomUUID(), "linked to another Microsoft account", linked.id);
    expect((await db.user.findUniqueOrThrow({ where: { id: linked.id } })).microsoftOid).not.toBeNull();
  }, TIMEOUT);

  it("counts a refused callback toward the global limit and stops at it", async () => {
    const before = await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } });
    await db.authAttempt.createMany({ data: Array.from({ length: 100 }, () => ({ key: GLOBAL_SIGN_IN_KEY })) });
    const result = await tryOnce("alice@firm.example", randomUUID());
    expect(result.response.headers.get("location")).toMatch(/\/login\?ms=limit$/);
    expect(fake.calls("POST", "/:tenant/oauth2/v2.0/token")).toHaveLength(0);
    // Over the limit only logs: a loop of requests cannot fill the audit log.
    expect(await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } })).toBe(before);
  }, TIMEOUT);
});

describe("Microsoft sign-in id_token checks", () => {
  it("refuses a token the tenant's key did not sign: another key with the same key id, an unknown key id, HS256 and alg none", async () => {
    const user = await makeStaff();
    const other = await makeSigningKey("test-kid-1");
    const forged: ((claims: JWTPayload) => Promise<string>)[] = [
      (claims) => mintIdToken(key, claims, { signWith: other.privateKey }),
      (claims) => mintIdToken(key, claims, { kid: "kid-the-tenant-never-published" }),
      (claims) => mintForgedAlgIdToken(key, claims, "HS256"),
      (claims) => mintForgedAlgIdToken(key, claims, "none"),
      // Signed with the tenant's own key, only the algorithm differs: refused by the RS256-only rule alone.
      (claims) => mintForgedAlgIdToken(key, claims, "PS256"),
      (claims) => mintForgedAlgIdToken(key, claims, "RS512"),
    ];
    for (const mint of forged) await tryRefused(user.email, randomUUID(), "code or id token refused", user.id, { mint });
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).microsoftOid).toBeNull();
  }, TIMEOUT);

  it("refuses a guest account, but signs in a member whose idp is the issuer or the tenant's sts.windows.net address", async () => {
    const guest = await makeStaff();
    await tryRefused(guest.email, randomUUID(), "guest account", guest.id, { claims: { idp: "https://sts.windows.net/" + randomUUID() + "/" } });
    await tryRefused(guest.email, randomUUID(), "guest account", guest.id, { claims: { idp: "live.com" } });
    for (const idp of ["https://login.microsoftonline.com/" + tenantId + "/v2.0", "https://sts.windows.net/" + tenantId + "/"]) {
      const member = await makeStaff();
      const result = await tryOnce(member.email, randomUUID(), { claims: { idp } });
      expect(result.response.cookies.get("op_session")?.value).toBeTruthy();
    }
  }, TIMEOUT);

  it("links by the Microsoft sign-in name only, never by the email claim", async () => {
    const user = await makeStaff();
    await tryRefused(user.email, randomUUID(), "no matching staff member", undefined, { claims: { preferred_username: undefined, email: user.email } });
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).microsoftOid).toBeNull();
  }, TIMEOUT);

  it("writes Microsoft's error code and the error class to the log, and nothing of Microsoft's text", async () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => undefined);
    try {
      const tokenReply = { status: 400, json: { error: "invalid_client", error_description: "AADSTS7000215: secret text from Microsoft" } };
      await tryRefused("someone@firm.example", randomUUID(), "code or id token refused", undefined, { tokenReply });
      const text = JSON.stringify(warn.mock.calls);
      expect(text).toContain("invalid_client");
      expect(text.includes("AADSTS7000215")).toBe(false);
    } finally {
      warn.mockRestore();
    }
  }, TIMEOUT);
});

describe("Microsoft sign-in and workspaces", () => {
  it("does not sign in staff of a workspace that has not switched sign-in on, and keeps their name out of the other workspace's log", async () => {
    const elsewhere = (await makeWorkspace("ms-signin-elsewhere")).id;
    workspaces.push(elsewhere);
    const role = await makeRole(elsewhere, [["companies", "READ"]]);
    const email = "bob-" + uniqueSuffix() + "@firm.example";
    const bob = await db.user.update({ where: { id: (await makeUser({ name: "Bob Lim" })).id }, data: { email } });
    await makeMembership(bob.id, elsewhere, role.id);
    const result = await tryOnce(email, randomUUID());
    expect(result.response.cookies.get("op_session")?.value).toBeUndefined();
    expect(await db.session.count({ where: { userId: bob.id } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId, resourceId: bob.id } })).toBe(0);
    // Not even a refusal that names a linked person: a user already linked to another account id, in a workspace without sign-in.
    await db.user.update({ where: { id: bob.id }, data: { microsoftOid: randomUUID() } });
    await tryOnce(email, randomUUID());
    expect(await db.auditLog.count({ where: { workspaceId, resourceId: bob.id } })).toBe(0);
  }, TIMEOUT);

  it("signs a person in to a workspace with sign-in on, even when they used another workspace last, and refuses a suspended membership", async () => {
    const elsewhere = (await makeWorkspace("ms-signin-last")).id;
    workspaces.push(elsewhere);
    const user = await makeStaff();
    const role = await makeRole(elsewhere, [["companies", "READ"]]);
    await makeMembership(user.id, elsewhere, role.id);
    await db.session.create({ data: { userId: user.id, workspaceId: elsewhere, expiresAt: new Date(Date.now() + 3_600_000) } });
    const result = await tryOnce(user.email, randomUUID());
    expect(result.response.cookies.get("op_session")?.value).toBeTruthy();
    expect(await db.session.count({ where: { userId: user.id, workspaceId } })).toBe(1);

    const suspended = await makeStaff();
    await db.membership.updateMany({ where: { userId: suspended.id }, data: { status: "SUSPENDED" } });
    await tryRefused(suspended.email, randomUUID(), "no matching staff member");
  }, TIMEOUT);
});

describe("A session opened with Microsoft", () => {
  it("carries that in its token, and may only move into a workspace that has switched Microsoft sign-in on", async () => {
    const user = await makeStaff();
    const other = (await makeWorkspace("ms-signin-switch")).id;
    workspaces.push(other);
    const role = await makeRole(other, [["companies", "READ"]]);
    await makeMembership(user.id, other, role.id);
    const result = await tryOnce(user.email, randomUUID());
    const loaded = await loadSessionByToken(result.response.cookies.get("op_session")?.value);
    expect(loaded?.viaMicrosoft).toBe(true);
    // The workspace without the switch is refused with the plain message; the one with it is let in.
    await expect(assertMicrosoftMayEnter(other)).rejects.toThrow("Sign in with your password to open that workspace.");
    await expect(assertMicrosoftMayEnter(workspaceId)).resolves.toBeUndefined();
    await addSignInConnector(other, tenantId, CLIENT_ID);
    await expect(assertMicrosoftMayEnter(other)).resolves.toBeUndefined();
    // A password session says nothing of Microsoft.
    const password = await createSession({ userId: user.id, workspaceId, remember: false });
    expect((await loadSessionByToken(password))?.viaMicrosoft).toBe(false);
  }, TIMEOUT);
});

describe("Microsoft sign-in with two sign-in workspaces", () => {
  it("writes a refusal that names a person only to the sign-in workspaces they belong to", async () => {
    const shared = (await makeWorkspace("ms-signin-shared")).id;
    const apart = (await makeWorkspace("ms-signin-apart")).id;
    workspaces.push(shared, apart);
    await addSignInConnector(shared, tenantId, CLIENT_ID);
    await addSignInConnector(apart, tenantId, CLIENT_ID);
    const alice = await makeStaff();
    const role = await makeRole(shared, [["companies", "READ"]]);
    await makeMembership(alice.id, shared, role.id);
    // First link, and the link loses the race to another account (it returns false): the refusal that names Alice.
    link.lose = true;
    try {
      await tryOnce(alice.email, randomUUID());
    } finally {
      link.lose = false;
    }
    const rows = (id: string) => db.auditLog.count({ where: { workspaceId: id, action: "SIGN_IN_FAILED", resourceId: alice.id } });
    expect(await rows(workspaceId)).toBeGreaterThan(0);
    expect(await rows(shared)).toBeGreaterThan(0);
    expect(await rows(apart)).toBe(0);
  }, TIMEOUT);
});

describe("Microsoft sign-in rate limits and linking", () => {
  it("keeps Microsoft sign-in working while password guesses on the same account are used up", async () => {
    const user = await makeStaff();
    const passwordKey = signInKey(user.email);
    await db.authAttempt.createMany({ data: Array.from({ length: 5 }, () => ({ key: passwordKey })) });
    try {
      const result = await tryOnce(user.email, randomUUID());
      expect(result.response.cookies.get("op_session")?.value).toBeTruthy();
    } finally {
      await db.authAttempt.deleteMany({ where: { key: passwordKey } });
    }
  }, TIMEOUT);

  it("stops a Microsoft account at its own per-account limit, and gives the global slot back", async () => {
    const user = await makeStaff();
    const accountKey = microsoftSignInKey(user.email);
    await db.authAttempt.createMany({ data: Array.from({ length: SIGN_IN_PER_ACCOUNT.limit }, () => ({ key: accountKey })) });
    try {
      const before = await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } });
      const result = await tryOnce(user.email, randomUUID());
      expect(result.response.headers.get("location")).toMatch(/\/login\?ms=limit$/);
      expect(result.response.cookies.get("op_session")?.value).toBeUndefined();
      expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
      expect(await db.auditLog.count({ where: { workspaceId, action: "SIGN_IN_FAILED" } })).toBe(before);
      expect(await db.authAttempt.count({ where: { key: GLOBAL_SIGN_IN_KEY } })).toBe(0);
    } finally {
      await db.authAttempt.deleteMany({ where: { key: accountKey } });
    }
  }, TIMEOUT);

  it("takes a second first-link by the same account id as the same account, once", async () => {
    const user = await makeStaff();
    const oid = randomUUID();
    const roleId = (await db.membership.findFirstOrThrow({ where: { userId: user.id } })).roleId;
    const ctx = { userId: user.id, workspaceId, roleId, actor: "person" as const, channel: "portal" as const };
    const tryLink = (id: string) => db.$transaction((tx) => linkMicrosoftAccount(tx, ctx, { id: user.id, name: "Alice Tan" }, id));
    expect(await tryLink(oid)).toBe(true);
    expect(await tryLink(oid)).toBe(true);
    expect(await tryLink(randomUUID())).toBe(false);
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).microsoftOid).toBe(oid);
    expect(await db.auditLog.count({ where: { workspaceId, action: "MICROSOFT_ACCOUNT_LINKED", resourceId: user.id } })).toBe(1);
  }, TIMEOUT);
});

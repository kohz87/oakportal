import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { getGraphToken } from "@/lib/graph/get-graph-token";
import { graphErrorReply } from "../../../tests/helpers/fake-graph/graph-error-reply";
import { expectAllScripted } from "../../../tests/helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../../../tests/helpers/fake-graph/install-fake-graph";
import { networkError } from "../../../tests/helpers/fake-graph/network-error-reply";
import { throttledReply } from "../../../tests/helpers/fake-graph/throttled-reply";
import { microsoft365ValuesSchema } from "./microsoft-365-values-schema";
import { runConnectorTest } from "./run-connector-test";
import { testMicrosoft365Connection } from "./test-microsoft-365-connection";

const SECRET = "client-secret-made-up-ABC123";
const base = { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: SECRET };
const sleeps: number[] = [];
const noWait = { sleep: async (ms: number) => void sleeps.push(ms) };
const values = (extra: Record<string, unknown> = {}) => microsoft365ValuesSchema.parse({ ...base, ...extra });

beforeEach(() => {
  clearTokenCache();
  sleeps.length = 0;
});
afterEach(() => expectAllScripted());

describe("Microsoft 365 connection test", () => {
  it("always asks Microsoft for a new token, even when one is cached, and stores it", async () => {
    const fake = installFakeGraph();
    expect(await getGraphToken(base)).toBe("fake-token-1");
    fake.tokenReply = { json: { access_token: "fake-token-2", expires_in: 3600, token_type: "Bearer" } };
    const outcome = await testMicrosoft365Connection(values(), noWait);
    expect(outcome.ok).toBe(true);
    expect(fake.requests.filter((r) => r.kind === "token")).toHaveLength(2);
    // The new token replaced the old one in the cache: no third request.
    expect(await getGraphToken(base)).toBe("fake-token-2");
    expect(fake.requests.filter((r) => r.kind === "token")).toHaveLength(2);
  });

  it("with nothing but the app registration, tests only the token and says so", async () => {
    const fake = installFakeGraph();
    const outcome = await testMicrosoft365Connection(values(), noWait);
    expect(outcome).toEqual({ ok: true, message: "Token: ok. No site is set and no mailbox feature is on, so only the sign-in was tested." });
    expect(fake.requests.map((r) => r.kind)).toEqual(["token"]);
    expect(fake.requests[0]?.body).toContain("grant_type=client_credentials");
    expect(JSON.stringify(fake.requests[0]?.body)).not.toContain(SECRET);
    expect(fake.secretHosts()).toEqual(["login.microsoftonline.com"]);
  });

  it("names every configured part and reads each once with the token", async () => {
    const fake = installFakeGraph()
      .on("GET", "/sites/:site/drive", { json: { id: "d" } })
      .on("GET", "/users/:mb/mailFolders/inbox/messages", { json: { value: [] } })
      .on("GET", "/users/:mb/calendars", { json: { value: [] } });
    const outcome = await testMicrosoft365Connection(values({ siteId: "site-made-up", mailbox: "Office@Firm.example", syncMail: true, calendarEnabled: true }), noWait);
    expect(outcome).toEqual({ ok: true, message: "Token: ok. SharePoint: ok. Mailbox: ok. Calendar: ok." });
    const graphCalls = fake.requests.filter((r) => r.kind === "graph");
    expect(graphCalls.map((r) => r.path)).toEqual(["/sites/site-made-up/drive", "/users/office@firm.example/mailFolders/inbox/messages", "/users/office@firm.example/calendars"]);
    expect(graphCalls.every((r) => r.headers.authorization === "Bearer fake-token-1")).toBe(true);
  });

  it("reads the library through its site when a library ID is given", async () => {
    const fake = installFakeGraph().on("GET", "/sites/:site/drives/:drive/root", { json: { id: "r" } });
    const outcome = await testMicrosoft365Connection(values({ siteId: "site-made-up", driveId: "drive-made-up" }), noWait);
    expect(outcome.message).toBe("Token: ok. SharePoint: ok.");
    expect(fake.requests.filter((r) => r.kind === "graph").map((r) => r.path)).toEqual(["/sites/site-made-up/drives/drive-made-up/root"]);
  });

  it("skips the parts that are not set up", async () => {
    const fake = installFakeGraph().on("GET", "/users/:mb/mailFolders/inbox/messages", { json: { value: [] } });
    const outcome = await testMicrosoft365Connection(values({ mailbox: "office@firm.example", syncMail: true }), noWait);
    expect(outcome.message).toBe("Token: ok. Mailbox: ok.");
    expect(fake.requests.filter((r) => r.kind === "graph")).toHaveLength(1);
  });

  it("says a mailbox the app cannot reach was refused, in plain words", async () => {
    installFakeGraph().on("GET", "/users/:mb/mailFolders/inbox/messages", graphErrorReply(403, "ErrorAccessDenied"));
    const outcome = await testMicrosoft365Connection(values({ mailbox: "office@firm.example", syncMail: true }), noWait);
    expect(outcome).toEqual({ ok: false, message: "Token: ok. Mailbox: refused (403): the app has no access to this mailbox." });
  });

  it("reports each failing part and still tests the others", async () => {
    installFakeGraph()
      .on("GET", "/sites/:site/drive", graphErrorReply(404, "itemNotFound"))
      .on("GET", "/users/:mb/mailFolders/inbox/messages", { json: { value: [] } })
      .on("GET", "/users/:mb/calendars", graphErrorReply(403, "ErrorAccessDenied"));
    const outcome = await testMicrosoft365Connection(values({ siteId: "s", mailbox: "office@firm.example", syncMail: true, calendarEnabled: true }), noWait);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toBe(
      "Token: ok. SharePoint: refused (404): the site or library was not found. Check the site ID and library ID. Mailbox: ok. Calendar: refused (403): the app has no access to this mailbox's calendar.",
    );
  });

  it("stops at the token when sign-in fails, without the secret in the message", async () => {
    const fake = installFakeGraph();
    fake.tokenReply = { status: 401, text: "invalid_client " + SECRET };
    const outcome = await runConnectorTest("SHAREPOINT", { ...base, siteId: "s", mailbox: "office@firm.example" });
    expect(outcome).toEqual({ ok: false, message: "Token: refused (401): check the client ID and client secret (it may have expired)." });
    expect(JSON.stringify(outcome)).not.toContain(SECRET);
    expect(fake.requests.every((r) => r.kind === "token")).toBe(true);
  });

  it("reports a Graph outage as failed, not refused, without retrying", async () => {
    const fake = installFakeGraph().on("GET", "/users/:mb/mailFolders/inbox/messages", throttledReply(null, 503));
    const outcome = await testMicrosoft365Connection(values({ mailbox: "office@firm.example", syncMail: true }), noWait);
    expect(outcome.message).toBe("Token: ok. Mailbox: failed (503): Microsoft Graph had a problem. Try again.");
    expect(fake.requests.filter((r) => r.kind === "graph")).toHaveLength(1);
    expect(sleeps).toEqual([]);
  });

  it("reports a network failure in plain words", async () => {
    installFakeGraph().on("GET", "/users/:mb/mailFolders/inbox/messages", networkError());
    const outcome = await testMicrosoft365Connection(values({ mailbox: "office@firm.example", syncMail: true }), noWait);
    expect(outcome.message).toBe("Token: ok. Mailbox: failed: could not reach Microsoft Graph.");
  });

  it("with only Send email on, reads nothing from the mailbox and says sending is not tested here", async () => {
    const fake = installFakeGraph();
    const outcome = await testMicrosoft365Connection(values({ mailbox: "office@firm.example", sendMail: true }), noWait);
    expect(outcome).toEqual({ ok: true, message: "Token: ok. Send email: not tested here (use Send a test email)." });
    expect(fake.requests.filter((r) => r.kind === "graph")).toHaveLength(0);
  });

  it("reads the calendar only when it is on, and the inbox only when mail sync is on", async () => {
    const fake = installFakeGraph().on("GET", "/users/:mb/calendars", { json: { value: [] } });
    const outcome = await testMicrosoft365Connection(values({ mailbox: "office@firm.example", calendarEnabled: true }), noWait);
    expect(outcome.message).toBe("Token: ok. Calendar: ok.");
    expect(fake.requests.filter((r) => r.kind === "graph").map((r) => r.path)).toEqual(["/users/office@firm.example/calendars"]);
  });

  it("finishes within about 30 seconds: no retries, and timeouts that add up to under 30 s", async () => {
    const fake = installFakeGraph()
      .on("GET", "/sites/:site/drive", throttledReply(1))
      .on("GET", "/users/:mb/mailFolders/inbox/messages", throttledReply(1, 503))
      .on("GET", "/users/:mb/calendars", throttledReply(1, 504));
    const timeouts: number[] = [];
    const spy = vi.spyOn(AbortSignal, "timeout").mockImplementation((ms: number) => {
      timeouts.push(ms);
      return new AbortController().signal;
    });
    const outcome = await testMicrosoft365Connection(values({ siteId: "s", mailbox: "office@firm.example", syncMail: true, calendarEnabled: true }), noWait);
    spy.mockRestore();
    expect(outcome.ok).toBe(false);
    expect(fake.requests).toHaveLength(4); // the token and one try for each of the three parts
    expect(sleeps).toEqual([]);
    expect(timeouts).toHaveLength(4);
    expect(timeouts.reduce((sum, ms) => sum + ms, 0)).toBeLessThanOrEqual(30_000);
  });

  it("answers 'incomplete' for settings that fail validation", async () => {
    installFakeGraph();
    expect(await runConnectorTest("SHAREPOINT", { ...base, sendMail: true })).toEqual({ ok: false, message: "The settings are incomplete. Save them first." });
  });
});

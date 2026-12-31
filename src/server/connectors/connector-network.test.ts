import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { ACRA_METADATA_URL } from "@/server/acra/sync/acra-sync-config";
import { runConnectorTest } from "./run-connector-test";

vi.mock("./assert-allowed-host", () => ({ resolveAllowedHost: vi.fn(async (host: string) => host) }));

const SECRET_KEY = "sk-made-up-SECRET-key-999";
const sendMail = vi.fn();
const verify = vi.fn();
const close = vi.fn();

vi.mock("nodemailer", () => ({
  createTransport: vi.fn(() => ({ verify, sendMail, close })),
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const smtpConfig = {
  host: "smtp.harbourline.example",
  port: 587,
  secure: false,
  user: "mailer",
  pass: SECRET_KEY,
  fromAddress: "office@harbourline.example",
  fromName: "Harbourline Logistics",
};

beforeEach(() => {
  clearTokenCache();
  verify.mockReset();
  sendMail.mockReset();
  close.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SMTP test", () => {
  it("passes when the server accepts the login", async () => {
    verify.mockResolvedValue(true);
    const outcome = await runConnectorTest("SMTP", smtpConfig);
    expect(outcome).toEqual({ ok: true, message: "Connected to the SMTP server." });
    expect(sendMail).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
  });

  it("sends one test message to the given address and reports it", async () => {
    verify.mockResolvedValue(true);
    sendMail.mockResolvedValue({});
    const outcome = await runConnectorTest("SMTP", smtpConfig, "staff@harbourline.example");
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "staff@harbourline.example" }));
    expect(outcome.message).toContain("staff@harbourline.example");
  });

  it("gives a fixed message and never the server text or the password", async () => {
    verify.mockRejectedValue(new Error("535 auth failed for mailer with " + SECRET_KEY));
    const outcome = await runConnectorTest("SMTP", smtpConfig);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toBe("Could not connect or sign in. Check the host, port, encryption and login.");
    expect(JSON.stringify(outcome)).not.toContain(SECRET_KEY);
  });

  it("reports a failed test send separately from a failed login", async () => {
    verify.mockResolvedValue(true);
    sendMail.mockRejectedValue(new Error("rejected " + SECRET_KEY));
    const outcome = await runConnectorTest("SMTP", smtpConfig, "staff@harbourline.example");
    expect(outcome.message).toBe("Connected, but the test message could not be sent.");
    expect(JSON.stringify(outcome)).not.toContain(SECRET_KEY);
  });
});

describe("AI test", () => {
  const aiConfig = { provider: "openrouter", apiKey: SECRET_KEY, defaultModel: "example/model-a", purposeModels: {} };

  it("passes with one completion through the OpenRouter provider", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ model: "example/model-a", choices: [{ message: { content: "OK" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await runConnectorTest("AI", aiConfig);
    expect(outcome).toEqual({ ok: true, message: "The model example/model-a answered." });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not echo the provider's error body", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad key " + SECRET_KEY, { status: 401 })));
    const outcome = await runConnectorTest("AI", aiConfig);
    expect(outcome.ok).toBe(false);
    expect(JSON.stringify(outcome)).not.toContain(SECRET_KEY);
  });

  it("says a provider that is not built yet is not available", async () => {
    const outcome = await runConnectorTest("AI", { ...aiConfig, provider: "anthropic" });
    expect(outcome).toEqual({ ok: false, message: "The Anthropic AI provider is not available yet." });
  });
});

describe("rate and screening tests", () => {
  it("passes when the MAS endpoint answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("[]", { status: 200 })));
    const outcome = await runConnectorTest("MAS_RATES", { endpoint: "https://rates.example/api", apiKey: "" });
    expect(outcome.ok).toBe(true);
  });

  it("gives the HTTP status but not the body when the ACRA collection cannot be read", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down " + SECRET_KEY, { status: 503 })));
    const outcome = await runConnectorTest("ACRA", { datasetId: "d_example", apiKey: SECRET_KEY });
    expect(outcome).toEqual({ ok: false, message: "The ACRA collection could not be read (HTTP 503)." });
  });

  it("reads the collection metadata with x-api-key when a key is saved, and without it otherwise", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const withKey = await runConnectorTest("ACRA", { datasetId: "d_old", apiKey: SECRET_KEY });
    const withoutKey = await runConnectorTest("ACRA", { apiKey: "" });
    expect(withKey).toEqual({
      ok: true,
      message: "The ACRA collection on data.gov.sg was found. This read does not check the API key itself; the key is sent with every sync.",
    });
    expect(withoutKey).toEqual({ ok: true, message: "The ACRA collection on data.gov.sg was found." });
    const calls = fetchMock.mock.calls as unknown as [string, { headers: Record<string, string> }][];
    expect(calls[0]![0]).toBe(ACRA_METADATA_URL);
    expect(calls[0]![1].headers["x-api-key"]).toBe(SECRET_KEY);
    expect(calls[1]![0]).toBe(ACRA_METADATA_URL);
    expect(calls[1]![1].headers).not.toHaveProperty("x-api-key");
    // The same browser-like User-Agent as the sync, which the government endpoints expect.
    expect(calls[0]![1].headers["User-Agent"]).toContain("Mozilla/5.0");
    expect(calls[1]![1].headers["User-Agent"]).toContain("Mozilla/5.0");
  });

  it("counts the screening service as reachable on any HTTP answer below 500", async () => {
    const fetchMock = vi.fn(async () => new Response("login page", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await runConnectorTest("SCREENING", { baseUrl: "https://screening.example", accountId: "ZZ-1", username: "zz", password: "zz-secret" });
    expect(outcome.ok).toBe(true);
    // Only that it answers: the sign-in stays here.
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("zz-secret");
  });

  it("reports a network failure with no detail", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("getaddrinfo ENOTFOUND secret-host"); }));
    const outcome = await runConnectorTest("MAS_RATES", { endpoint: "https://rates.example/api", apiKey: "" });
    expect(outcome).toEqual({ ok: false, message: "The MAS rate endpoint did not answer." });
  });

  it("says incomplete settings before any network call", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await runConnectorTest("SCREENING", { baseUrl: "http://screening.example", accountId: "ZZ-1", username: "zz", password: "k" });
    expect(outcome.message).toBe("The settings are incomplete. Save them first.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses to test planned and file connectors", async () => {
    expect((await runConnectorTest("ACCOUNTING", {})).ok).toBe(false);
    expect((await runConnectorTest("STORAGE", {})).ok).toBe(false);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveAllowedHost } from "./assert-allowed-host";
import { runConnectorTest } from "./run-connector-test";

const createTransport = vi.fn();
const verify = vi.fn();
const close = vi.fn();

vi.mock("nodemailer", () => ({
  createTransport: (...args: unknown[]) => {
    createTransport(...args);
    return { verify, sendMail: vi.fn(), close };
  },
}));
vi.mock("./assert-allowed-host", () => ({ resolveAllowedHost: vi.fn() }));

const resolveMock = vi.mocked(resolveAllowedHost);
const smtp = { host: "mail.kopilane.example", port: 587, secure: false, fromAddress: "office@kopilane.example" };

beforeEach(() => {
  resolveMock.mockReset();
  createTransport.mockReset();
  verify.mockReset();
  close.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HTTP connector tests", () => {
  it("does not call out when the host is refused", async () => {
    resolveMock.mockRejectedValue(new Error("private address"));
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await runConnectorTest("MAS_RATES", { endpoint: "https://internal.example/api", apiKey: "" });
    expect(outcome).toEqual({ ok: false, message: "The MAS rate endpoint did not answer." });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(resolveMock).toHaveBeenCalledWith("internal.example", { kind: "http", port: 443 });
  });

  it("does not follow redirects and never shows the HTTP status", async () => {
    resolveMock.mockResolvedValue("203.0.113.5");
    const fetchMock = vi.fn(async () => new Response(null, { status: 302, headers: { Location: "http://169.254.169.254/" } }));
    vi.stubGlobal("fetch", fetchMock);
    const outcome = await runConnectorTest("MAS_RATES", { endpoint: "https://rates.example/api", apiKey: "" });
    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ redirect: "manual" }));
    expect(outcome).toEqual({ ok: false, message: "The MAS rate endpoint did not answer." });
    const screening = await runConnectorTest("SCREENING", { baseUrl: "https://screening.example", accountId: "ZZ-1", username: "zz", password: "k" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("x", { status: 503 })));
    const failed = await runConnectorTest("SCREENING", { baseUrl: "https://screening.example", accountId: "ZZ-1", username: "zz", password: "k" });
    expect(screening.message).not.toMatch(/HTTP/);
    expect(failed).toEqual({ ok: false, message: "Sentroweb could not be reached." });
  });
});

describe("SMTP connector test", () => {
  it("connects to the checked address and verifies the certificate against the typed host", async () => {
    resolveMock.mockResolvedValue("198.51.100.20");
    verify.mockResolvedValue(true);
    await runConnectorTest("SMTP", smtp);
    expect(resolveMock).toHaveBeenCalledWith("mail.kopilane.example", { kind: "smtp", port: 587 });
    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "198.51.100.20", tls: { servername: "mail.kopilane.example" } }),
    );
  });

  it("gives the fixed failure message and opens no connection when the host is refused", async () => {
    resolveMock.mockRejectedValue(new Error("link-local"));
    const outcome = await runConnectorTest("SMTP", smtp);
    expect(outcome).toEqual({ ok: false, message: "Could not connect or sign in. Check the host, port, encryption and login." });
    expect(createTransport).not.toHaveBeenCalled();
  });
});

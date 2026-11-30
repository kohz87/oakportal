import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createServer as createTlsServer, type Server as TlsServer } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPinnedFetch } from "./create-pinned-fetch";
import { ScoreCaError } from "./score-ca-error";

let server: Server;
let port: number;
let seenHost = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    seenHost = String(req.headers.host);
    res.statusCode = 200;
    res.end(req.url === "/big" ? "x".repeat(200_000) : "hello");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe("createPinnedFetch", () => {
  it("connects to the vetted address whatever the name says, and keeps the name as Host", async () => {
    const pinned = createPinnedFetch("127.0.0.1");
    const res = await pinned("http://score.invalid:" + port + "/hooks/a", { method: "POST", body: "{}" });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("hello");
    expect(seenHost).toBe("score.invalid:" + port);
  });

  it("opens a fresh connection for every call (no pooled socket)", async () => {
    const pinned = createPinnedFetch("127.0.0.1");
    const ports = new Set<number>();
    server.on("connection", (socket) => ports.add(socket.remotePort ?? 0));
    for (let i = 0; i < 3; i++) await (await pinned("http://score.invalid:" + port + "/x", { method: "POST", body: "{}" })).text();
    expect(ports.size).toBe(3);
  });

  it("keeps at most the byte limit of the answer", async () => {
    const pinned = createPinnedFetch("127.0.0.1", 1024);
    const res = await pinned("http://score.invalid:" + port + "/big", { method: "POST", body: "{}" });
    expect((await res.text()).length).toBeLessThan(200_000);
  });
});

// A throwaway self-signed certificate for score.example.test and 127.0.0.1, made with openssl at test time (no key is stored).
let hasOpenssl = true;
try {
  execFileSync("openssl", ["version"], { stdio: "ignore" });
} catch {
  hasOpenssl = false;
}

// A skip must say why, so a CI box without openssl does not look green by silence.
if (!hasOpenssl) it.skip("real-TLS tests skipped: openssl was not found on PATH", () => {});

describe.skipIf(!hasOpenssl)("createPinnedFetch over https with Score's CA", () => {
  const dir = mkdtempSync(join(tmpdir(), "score-tls-"));
  const caFile = join(dir, "ca.crt");
  let tls: TlsServer;
  let tlsPort: number;

  beforeAll(async () => {
    execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-keyout", join(dir, "k.pem"), "-out", caFile, "-days", "2", "-subj", "/CN=made-up-score-ca", "-addext", "subjectAltName=DNS:score.example.test,IP:127.0.0.1"], { stdio: "ignore" });
    tls = createTlsServer({ key: readFileSync(join(dir, "k.pem")), cert: readFileSync(caFile) }, (_req, res) => res.end("secure"));
    await new Promise<void>((resolve) => tls.listen(0, "127.0.0.1", resolve));
    tlsPort = (tls.address() as AddressInfo).port;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => tls.close(() => resolve()));
    rmSync(dir, { recursive: true, force: true });
  });

  const NAME = "score.example.test";
  const call = (env: Record<string, string>, host = NAME) =>
    createPinnedFetch("127.0.0.1", undefined, env)("https://" + host + ":" + tlsPort + "/hooks/a", { method: "POST", body: "{}" });
  const listed = (host: string) => ({ SCORE_TRIGGER_ORIGINS: "https://" + host + ":" + tlsPort, SCORE_CA_FILE: caFile });

  it("trusts the CA for a listed origin, by name and by IP", async () => {
    expect(await (await call(listed(NAME))).text()).toBe("secure");
    expect(await (await call(listed("127.0.0.1"), "127.0.0.1")).text()).toBe("secure");
  });

  it("still checks the certificate's name for a listed origin", async () => {
    await expect(call(listed("other.example.test"), "other.example.test")).rejects.toThrow();
  });

  it("does not trust the CA for an unlisted origin", async () => {
    await expect(call({ SCORE_TRIGGER_ORIGINS: "https://other.example.test:" + tlsPort, SCORE_CA_FILE: caFile })).rejects.toThrow();
    await expect(call({})).rejects.toThrow();
  });

  it("fails with a certificate error that send-trigger reports as untrusted", async () => {
    const { isScoreTlsError } = await import("./is-score-tls-error");
    const err = await call({}).catch((e: unknown) => e);
    expect(isScoreTlsError(err)).toBe(true);
  });

  it("fails with a ScoreCaError when the CA file cannot be read", async () => {
    await expect(call({ ...listed(NAME), SCORE_CA_FILE: join(dir, "nope.crt") })).rejects.toBeInstanceOf(ScoreCaError);
  });
});

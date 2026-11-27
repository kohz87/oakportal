import { beforeEach, describe, expect, it, vi } from "vitest";
import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";
process.env.SESSION_SECRET ??= "test-session-secret-for-socket-signature";
const socketIpHeaders = (ip: string) => ({ "x-oak-socket-ip": ip, "x-oak-socket-sig": signSocketIp(ip, process.env.SESSION_SECRET!) });

const readSignedDownload = vi.fn();
const checkRateLimit = vi.fn();
const recordAttempt = vi.fn();

vi.mock("@/server/esigning/public/read-signed-download", () => ({ readSignedDownload }));
vi.mock("@/lib/auth/rate-limit/check-rate-limit", () => ({ checkRateLimit }));
vi.mock("@/lib/auth/rate-limit/record-attempt", () => ({ recordAttempt }));

const { GET } = await import("./route");

const CERT = "OAK-7F3K-29QD";
const GOOD_QUERY = "a=art_kopi1&x=1800000000&s=sig-abc_DEF";

function request(query: string, headers: Record<string, string> = {}): Request {
  return new Request("https://sign.kopi.example/verify/" + CERT + "/download?" + query, {
    headers: { ...socketIpHeaders("203.0.113.7"), ...headers },
  });
}

function call(id: string, query: string, headers?: Record<string, string>): Promise<Response> {
  return GET(request(query, headers), { params: Promise.resolve({ id }) });
}

describe("GET /verify/[id]/download", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    checkRateLimit.mockResolvedValue({ ok: true });
    recordAttempt.mockResolvedValue(undefined);
  });

  it("answers 404 for a malformed certificate id without reading anything", async () => {
    const res = await call("not-an-id", GOOD_QUERY);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Not found");
    expect(readSignedDownload).not.toHaveBeenCalled();
  });

  it("answers 404 for an expired or otherwise refused link, with no reason given", async () => {
    readSignedDownload.mockResolvedValue(null);
    const res = await call(CERT, GOOD_QUERY);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Not found");
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(readSignedDownload).toHaveBeenCalledWith(
      expect.objectContaining({ certificateId: CERT, artifactId: "art_kopi1", expiresAt: "1800000000", signature: "sig-abc_DEF" }),
    );
  });

  it("answers 404 when a query parameter is missing", async () => {
    const res = await call(CERT, "a=art_kopi1&x=1800000000");
    expect(res.status).toBe(404);
    expect(readSignedDownload).not.toHaveBeenCalled();
  });

  it("returns the signed PDF as an attachment with the security headers", async () => {
    const bytes = new TextEncoder().encode("%PDF-1.7 sample");
    readSignedDownload.mockResolvedValue({ name: "Harbourline Logistics NDA.pdf", type: "application/pdf", bytes });
    const res = await call(CERT, GOOD_QUERY);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="Harbourline-Logistics-NDA.pdf"');
    expect(res.headers.get("content-length")).toBe(String(bytes.byteLength));
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
  });

  it("answers 429 once the per-IP limit is reached, before any read", async () => {
    checkRateLimit.mockResolvedValue({ ok: false, retryAfterSeconds: 3600 });
    const res = await call(CERT, GOOD_QUERY);
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("3600");
    expect(checkRateLimit).toHaveBeenCalledWith([
      expect.objectContaining({ key: "verify:download:203.0.113.7", limit: 60 }),
      expect.objectContaining({ key: "verify:download-cert:" + CERT }),
    ]);
    expect(readSignedDownload).not.toHaveBeenCalled();
  });

  it("uses only the certificate key when the request carries no socket address", async () => {
    readSignedDownload.mockResolvedValue(null);
    await call(CERT, GOOD_QUERY, { "x-oak-socket-ip": "", "x-forwarded-for": "198.51.100.9" });
    expect(checkRateLimit).toHaveBeenCalledWith([expect.objectContaining({ key: "verify:download-cert:" + CERT })]);
  });

  it("answers 404, not 500, when reading the signed copy throws", async () => {
    readSignedDownload.mockRejectedValue(new Error("file missing"));
    const res = await call(CERT, GOOD_QUERY);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Not found");
  });

  it("refuses server action and RSC requests with 403", async () => {
    const res = await call(CERT, GOOD_QUERY, { "next-action": "abc" });
    expect(res.status).toBe(403);
    expect(readSignedDownload).not.toHaveBeenCalled();
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { ValidationError } from "@/lib/errors";
import { sendTrigger, SCORE_BODY_LIMIT_BYTES } from "./send-trigger";

const SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
const KEY = Buffer.from("0123456789abcdef0123456789abcdef");
const TRIGGER = "http://127.0.0.1:8740/hooks/trg_1";
const BODY = JSON.stringify({ ref: "Kopi Lane Holdings", title: "Company summary", details: [] });

// Verifies a signature the way a receiver does: same algorithm, computed here independently of signWebhook.
function verify(headers: Record<string, string>, body: string): boolean {
  const expected = "v1," + createHmac("sha256", KEY)
    .update(headers["webhook-id"] + "." + headers["webhook-timestamp"] + "." + body)
    .digest("base64");
  return headers["webhook-signature"] === expected;
}

function okFetch(status: number, text: string) {
  return vi.fn(async () => new Response(text, { status }));
}

describe("sendTrigger with a mocked fetch", () => {
  it("POSTs the raw body with signed headers that verify", async () => {
    const fetchImpl = okFetch(200, '{"ok":true,"jobId":"job_7"}');
    const result = await sendTrigger({
      triggerUrl: TRIGGER,
      secret: SECRET,
      body: BODY,
      fetchImpl,
      webhookId: "msg_fixed",
      timestamp: 1767225600,
    });
    expect(result).toEqual({ ok: true, status: 200, bodyText: '{"ok":true,"jobId":"job_7"}' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(TRIGGER);
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("manual");
    expect(init.body).toBe(BODY);
    const headers = init.headers as Record<string, string>;
    expect(headers["webhook-id"]).toBe("msg_fixed");
    expect(headers["webhook-timestamp"]).toBe("1767225600");
    expect(verify(headers, BODY)).toBe(true);
  });

  it("returns a timeout result when the call is aborted", async () => {
    const fetchImpl = vi.fn(async () => {
      const err = new Error("aborted");
      err.name = "TimeoutError";
      throw err;
    });
    const result = await sendTrigger({ triggerUrl: TRIGGER, secret: SECRET, body: BODY, fetchImpl });
    expect(result).toEqual({ ok: false, reason: "timeout", message: "Score did not answer in time." });
  });

  it("returns an unreachable result when the network fails", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const result = await sendTrigger({ triggerUrl: TRIGGER, secret: SECRET, body: BODY, fetchImpl });
    expect(result).toMatchObject({ ok: false, reason: "unreachable" });
  });

  it("refuses a link-local address without calling fetch", async () => {
    const fetchImpl = okFetch(200, "{}");
    const result = await sendTrigger({
      triggerUrl: "https://169.254.169.254/hooks/trg_1",
      secret: SECRET,
      body: BODY,
      fetchImpl,
    });
    expect(result).toMatchObject({ ok: false, reason: "blocked" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses a plain http address that is not this machine", async () => {
    const fetchImpl = okFetch(200, "{}");
    await expect(
      sendTrigger({ triggerUrl: "http://example.com/hooks/trg_1", secret: SECRET, body: BODY, fetchImpl }),
    ).rejects.toThrow(ValidationError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses a body over the 256 KB limit", async () => {
    const fetchImpl = okFetch(200, "{}");
    const big = "x".repeat(SCORE_BODY_LIMIT_BYTES + 1);
    await expect(sendTrigger({ triggerUrl: TRIGGER, secret: SECRET, body: big, fetchImpl })).rejects.toThrow(
      ValidationError,
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a malformed saved secret as blocked", async () => {
    const fetchImpl = okFetch(200, "{}");
    const result = await sendTrigger({ triggerUrl: TRIGGER, secret: "nope", body: BODY, fetchImpl });
    expect(result).toMatchObject({ ok: false, reason: "blocked" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  describe("Score on the LAN over https", () => {
    afterEach(() => vi.unstubAllEnvs());

    it("returns blocked, naming the path, when SCORE_CA_FILE cannot be read (nothing is sent)", async () => {
      vi.stubEnv("SCORE_TRIGGER_ORIGINS", "https://10.9.8.7:8741");
      vi.stubEnv("SCORE_CA_FILE", "/made/up/missing-ca.crt");
      const result = await sendTrigger({ triggerUrl: "https://10.9.8.7:8741/hooks/trg_1", secret: SECRET, body: BODY });
      expect(result).toMatchObject({ ok: false, reason: "blocked" });
      expect((result as { message: string }).message).toContain("/made/up/missing-ca.crt");
    });

    it("says the certificate was not trusted when TLS verification fails", async () => {
      const fetchImpl = vi.fn(async () => {
        throw Object.assign(new Error("fetch failed"), { code: "DEPTH_ZERO_SELF_SIGNED_CERT" });
      });
      const result = await sendTrigger({ triggerUrl: TRIGGER, secret: SECRET, body: BODY, fetchImpl });
      expect(result).toEqual({ ok: false, reason: "blocked", message: "Score's certificate was not trusted. Check SCORE_CA_FILE." });
    });

    it("refuses the same private address when the origin is not listed", async () => {
      const result = await sendTrigger({ triggerUrl: "https://10.9.8.7:8741/hooks/trg_1", secret: SECRET, body: BODY });
      expect(result).toMatchObject({ ok: false, reason: "blocked" });
    });
  });
});

import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { signWebhook } from "./sign-webhook";

// Vector computed outside this code with node:crypto:
// key bytes "0123456789abcdef0123456789abcdef", id "msg_2Kf9", timestamp 1767225600.
const SECRET = "whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
const ID = "msg_2Kf9";
const TIMESTAMP = 1767225600;
const BODY = '{"ref":"Kopi Lane Holdings","title":"Company summary","details":["Officers: 2"]}';
const EXPECTED = "v1,dZSfMdzLutAQkVPXE2XdBUqxx66w4kEQ82dB3CtOH5A=";

describe("signWebhook", () => {
  it("matches the Standard Webhooks vector", () => {
    expect(signWebhook({ secret: SECRET, webhookId: ID, timestamp: TIMESTAMP, body: BODY })).toBe(EXPECTED);
  });

  it("keys the HMAC with the decoded secret bytes, not the secret text", () => {
    const text = createHmac("sha256", SECRET).update(ID + "." + TIMESTAMP + "." + BODY).digest("base64");
    expect(signWebhook({ secret: SECRET, webhookId: ID, timestamp: TIMESTAMP, body: BODY })).not.toBe("v1," + text);
  });

  it("changes when the body, id or timestamp changes", () => {
    const base = signWebhook({ secret: SECRET, webhookId: ID, timestamp: TIMESTAMP, body: BODY });
    expect(signWebhook({ secret: SECRET, webhookId: ID, timestamp: TIMESTAMP, body: BODY + " " })).not.toBe(base);
    expect(signWebhook({ secret: SECRET, webhookId: "msg_other", timestamp: TIMESTAMP, body: BODY })).not.toBe(base);
    expect(signWebhook({ secret: SECRET, webhookId: ID, timestamp: TIMESTAMP + 1, body: BODY })).not.toBe(base);
  });
});

import { describe, expect, it } from "vitest";
import { decodeWebhookSecret } from "./decode-webhook-secret";

describe("decodeWebhookSecret", () => {
  it("decodes the base64 part to the key bytes", () => {
    expect(decodeWebhookSecret("whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=").toString("utf8")).toBe(
      "0123456789abcdef0123456789abcdef",
    );
  });

  it("accepts unpadded base64, as Score's contract allows", () => {
    expect(decodeWebhookSecret("whsec_MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY").length).toBe(32);
  });

  it("refuses a secret without the whsec_ prefix", () => {
    expect(() => decodeWebhookSecret("MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=")).toThrow("whsec_");
  });

  it("refuses text that is not base64", () => {
    expect(() => decodeWebhookSecret("whsec_not base64!")).toThrow("valid base64");
    expect(() => decodeWebhookSecret("whsec_")).toThrow("valid base64");
  });
});

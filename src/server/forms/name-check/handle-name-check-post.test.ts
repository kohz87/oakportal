import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolve: vi.fn(),
  access: vi.fn(),
  rate: vi.fn(),
  hasField: vi.fn(),
  check: vi.fn(),
  warn: vi.fn(),
}));
vi.mock("@/server/forms/public/resolve-form-by-public-id", () => ({ resolveFormByPublicId: mocks.resolve }));
vi.mock("@/server/forms/public/form-access-for", () => ({ formAccessFor: mocks.access }));
vi.mock("./check-name-check-rate", () => ({ checkNameCheckRate: mocks.rate }));
vi.mock("./has-name-check-field", () => ({ hasNameCheckField: mocks.hasField }));
vi.mock("./check-company-name", () => ({ checkCompanyName: mocks.check }));
vi.mock("@/lib/http/client-ip", () => ({ clientIp: () => "203.0.113.9" }));
vi.mock("@/lib/log/logger", () => ({ logger: { warn: mocks.warn, info: mocks.warn, error: mocks.warn, debug: mocks.warn } }));

import { handleNameCheckPost } from "./handle-name-check-post";
import { isNameCheckProofValid } from "./is-name-check-proof-valid";

// The proof is keyed from ENCRYPTION_KEY, so the test sets a fixed key of its own.
process.env.ENCRYPTION_KEY = "cd".repeat(32);

const PUBLIC_ID = "hl-test-abc123";
const body = (value: unknown) => JSON.stringify(value);
const post = (text: string, headers: Record<string, string> = {}) => {
  const all = { "content-type": "application/json", "content-length": String(Buffer.byteLength(text)), ...headers };
  return new Request("https://portal.example.test/f/" + PUBLIC_ID + "/name-check", { method: "POST", headers: all, body: text });
};
const GOOD = body({ fieldKey: "company_name", name: "ZZUXTEST CONSULTING" });
const RESULT = {
  name: "ZZUXTEST CONSULTING",
  available: true,
  assessment: "AVAILABLE",
  checkedAt: "2026-12-22T00:00:00.000Z",
  dataAsOf: null,
  records: [],
  reasonCodes: [],
};

describe("handleNameCheckPost", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.resolve.mockResolvedValue({ publicId: PUBLIC_ID, workspaceId: "ws-test", formId: "form-test" });
    mocks.access.mockResolvedValue("open");
    mocks.rate.mockResolvedValue(true);
    mocks.hasField.mockResolvedValue(true);
    mocks.check.mockResolvedValue(RESULT);
  });

  it("answers the check as JSON, never sets a cookie, and writes nothing", async () => {
    const response = await handleNameCheckPost(post(GOOD), PUBLIC_ID);
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { proof, ...answered } = await response.json();
    expect(answered).toEqual(RESULT);
    // The proof passes this name for this question of this form, and no other name.
    const checked = { proof, formId: "form-test", fieldKey: "company_name", nowMs: Date.now() };
    expect(isNameCheckProofValid({ ...checked, name: "ZZUXTEST CONSULTING" })).toBe(true);
    expect(isNameCheckProofValid({ ...checked, name: "ZZUXTEST OTHER" })).toBe(false);
    expect(mocks.check).toHaveBeenCalledWith(expect.objectContaining({ channel: "client-link" }), "ZZUXTEST CONSULTING");
  });

  it("answers at once, without a search, when all the search places are taken, and frees a place when a search ends", async () => {
    const waiting: (() => void)[] = [];
    mocks.check.mockImplementation(() => new Promise((resolve) => waiting.push(() => resolve(RESULT))));
    const running = [1, 2, 3].map(() => handleNameCheckPost(post(GOOD), PUBLIC_ID));
    await vi.waitFor(() => expect(mocks.check).toHaveBeenCalledTimes(3));
    const extra = await handleNameCheckPost(post(GOOD), PUBLIC_ID);
    expect(extra.status).toBe(429);
    expect(mocks.check).toHaveBeenCalledTimes(3);
    for (const finish of waiting) finish();
    expect((await Promise.all(running)).map((response) => response.status)).toEqual([200, 200, 200]);
    mocks.check.mockResolvedValue(RESULT);
    expect((await handleNameCheckPost(post(GOOD), PUBLIC_ID)).status).toBe(200);
  });

  it("frees the place when the check throws", async () => {
    mocks.check.mockRejectedValue(new Error("boom"));
    for (let i = 0; i < 4; i++) await expect(handleNameCheckPost(post(GOOD), PUBLIC_ID)).rejects.toThrow("boom");
  });

  it("refuses a server action", async () => {
    const response = await handleNameCheckPost(post(GOOD, { "next-action": "abc" }), PUBLIC_ID);
    expect(response.status).toBe(403);
    expect(mocks.resolve).not.toHaveBeenCalled();
  });

  it("asks for a declared length, and refuses one over the limit", async () => {
    const noLength = new Request("https://portal.example.test/f/x/name-check", { method: "POST", body: GOOD, headers: { "content-type": "application/json" } });
    expect((await handleNameCheckPost(noLength, PUBLIC_ID)).status).toBe(411);
    const big = "x".repeat(3000);
    expect((await handleNameCheckPost(post(big), PUBLIC_ID)).status).toBe(413);
  });

  it("answers an unknown form with 404, and takes no allowance", async () => {
    mocks.resolve.mockResolvedValue(null);
    expect((await handleNameCheckPost(post(GOOD), PUBLIC_ID)).status).toBe(404);
    expect(mocks.rate).not.toHaveBeenCalled();
  });

  it("refuses a throttled caller before reading the body", async () => {
    mocks.rate.mockResolvedValue(false);
    const request = post(GOOD);
    const response = await handleNameCheckPost(request, PUBLIC_ID);
    expect(response.status).toBe(429);
    expect(request.bodyUsed).toBe(false);
    expect(mocks.check).not.toHaveBeenCalled();
  });

  it("answers 404 for a form that is not open: a draft, a closed or a deleted one", async () => {
    for (const state of ["hidden", "closed"] as const) {
      mocks.access.mockResolvedValue(state);
      expect((await handleNameCheckPost(post(GOOD), PUBLIC_ID)).status).toBe(404);
    }
    expect(mocks.check).not.toHaveBeenCalled();
  });

  it("answers 404 for a question that is not a company name question of this form", async () => {
    mocks.hasField.mockResolvedValue(false);
    expect((await handleNameCheckPost(post(GOOD), PUBLIC_ID)).status).toBe(404);
    expect(mocks.check).not.toHaveBeenCalled();
  });

  it("answers 400 for a body that is not a valid check, and never checks the name", async () => {
    const response = await handleNameCheckPost(post("name=ZZUXTEST"), PUBLIC_ID);
    expect(response.status).toBe(400);
    expect(mocks.check).not.toHaveBeenCalled();
  });

  it("never logs the name it was asked about", async () => {
    await handleNameCheckPost(post(GOOD), PUBLIC_ID);
    expect(JSON.stringify(mocks.warn.mock.calls)).not.toContain("ZZUXTEST");
  });
});

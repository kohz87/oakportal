import { describe, expect, it } from "vitest";
import { deriveWebhookId } from "./derive-webhook-id";

const NOW = Date.UTC(2026, 10, 27, 9, 30, 10);
const BASE = { kind: "HAND_COMPANY", resourceId: "co_1", userId: "u_1" };

describe("deriveWebhookId", () => {
  it("repeats within a minute for the same person, kind and record", () => {
    expect(deriveWebhookId(BASE, NOW)).toBe(deriveWebhookId(BASE, NOW + 20_000));
    expect(deriveWebhookId(BASE, NOW)).toMatch(/^msg_[0-9a-f]{32}$/);
  });

  it("differs by minute, person, kind, record and detail", () => {
    const id = deriveWebhookId(BASE, NOW);
    expect(deriveWebhookId(BASE, NOW + 60_000)).not.toBe(id);
    expect(deriveWebhookId({ ...BASE, userId: "u_2" }, NOW)).not.toBe(id);
    expect(deriveWebhookId({ ...BASE, kind: "ASK_SCORE" }, NOW)).not.toBe(id);
    expect(deriveWebhookId({ ...BASE, resourceId: "co_2" }, NOW)).not.toBe(id);
    expect(deriveWebhookId({ ...BASE, detail: "q" }, NOW)).not.toBe(id);
  });
});

import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deriveWebhookId } from "@/lib/score/derive-webhook-id";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { automationWebhookId } from "./automation-webhook-id";

// The same step (effect key) always gets the same webhook id and link id, whatever the clock says when the retry runs.
afterEach(() => vi.useRealTimers());

const HEX64 = fc.stringMatching(/^[0-9a-f]{64}$/);
const instant = fc.date({ min: new Date("2020-01-01T00:00:00Z"), max: new Date("2040-01-01T00:00:00Z") });

describe("automation webhook id and link id", () => {
  it("are the same for one effect key whatever the clock", () => {
    fc.assert(
      fc.property(HEX64, instant, instant, (effectKey, first, second) => {
        vi.useFakeTimers();
        vi.setSystemTime(first);
        const webhookFirst = automationWebhookId(effectKey);
        const linkFirst = idForEffect(effectKey, "scoreJobLink");
        vi.setSystemTime(second);
        expect(automationWebhookId(effectKey)).toBe(webhookFirst);
        expect(idForEffect(effectKey, "scoreJobLink")).toBe(linkFirst);
        vi.useRealTimers();
      }),
      { numRuns: 200 },
    );
  });

  it("differ for different effect keys", () => {
    fc.assert(
      fc.property(
        HEX64,
        HEX64,
        (a, b) => {
          fc.pre(a !== b);
          expect(automationWebhookId(a)).not.toBe(automationWebhookId(b));
          expect(idForEffect(a, "scoreJobLink")).not.toBe(idForEffect(b, "scoreJobLink"));
        },
      ),
      { numRuns: 200 },
    );
  });

  it("has the webhook shape and does not collide with a person's minute-bucketed id", () => {
    const key = "ab".repeat(32);
    expect(automationWebhookId(key)).toMatch(/^msg_[0-9a-f]{32}$/);
    const person = deriveWebhookId({ kind: "HAND_COMPANY", resourceId: key, userId: null }, 0);
    expect(automationWebhookId(key)).not.toBe(person);
  });

  it("gives a link id shaped like the other ids", () => {
    expect(idForEffect("ab".repeat(32), "scoreJobLink")).toMatch(/^a[0-9a-f]{32}$/);
  });
});

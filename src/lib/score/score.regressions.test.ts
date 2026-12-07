import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { deriveQuestionId } from "./derive-question-id";
import { parseScoreOrigin } from "./parse-score-origin";
import { scoreTriggerOrigins } from "./score-trigger-origins";

// Regression properties: a retried Ask Score question must keep its id (Score drops a repeat call and keeps the first body), and only
// exact https origins may unlock LAN addresses for Score triggers (a nearly-right entry must never widen what Score may reach).
const idText = fc.stringMatching(/^[a-z0-9]{3,16}$/);
const host = fc.oneof(
  fc.tuple(fc.integer({ min: 1, max: 254 }), fc.integer({ min: 0, max: 254 }), fc.integer({ min: 0, max: 254 }), fc.integer({ min: 1, max: 254 })).map((p) => p.join(".")),
  fc.stringMatching(/^[a-z][a-z0-9]{1,10}\.lan$/),
);
const port = fc.integer({ min: 1025, max: 65535 });

describe("deriveQuestionId", () => {
  it("is the same on every retry, has a fixed readable shape, and is never shared by two different questions", () => {
    fc.assert(
      fc.property(idText, idText, idText, idText, (ws, hook, ws2, hook2) => {
        const id = deriveQuestionId(ws, hook);
        expect(deriveQuestionId(ws, hook)).toBe(id);
        expect(id).toMatch(/^ask_[0-9a-f]{24}$/);
        if (ws !== ws2 || hook !== hook2) expect(deriveQuestionId(ws2, hook2)).not.toBe(id);
      }),
      { numRuns: 200 },
    );
  });
});

describe("scoreTriggerOrigins", () => {
  it("accepts an exact https origin, written with any capitals or a trailing slash, and lists it once", () => {
    fc.assert(
      fc.property(host, port, (h, p) => {
        const origin = "https://" + h + ":" + p;
        expect(parseScoreOrigin(origin.toUpperCase().replace("HTTPS", "https"))).toBe(origin);
        expect(parseScoreOrigin(origin + "/")).toBe(origin);
        expect(scoreTriggerOrigins({ SCORE_TRIGGER_ORIGINS: origin + ", " + origin + "/" })).toEqual([origin]);
      }),
      { numRuns: 100 },
    );
  });
  it("skips every entry that is only nearly an origin, so a typo can never widen the list", () => {
    fc.assert(
      fc.property(host, port, fc.constantFrom("/api", "?x=1", "#top", "/a/b"), (h, p, tail) => {
        const origin = "https://" + h + ":" + p;
        for (const bad of [origin + tail, "http://" + h + ":" + p, "https://user@" + h + ":" + p, "https://user:pw@" + h, "ftp://" + h, h + ":" + p]) {
          expect(parseScoreOrigin(bad), bad).toBeNull();
        }
        expect(scoreTriggerOrigins({ SCORE_TRIGGER_ORIGINS: [origin + tail, origin].join(",") })).toEqual([origin]);
      }),
      { numRuns: 100 },
    );
  });
  it("lists nothing when the setting is missing or garbage", () => {
    expect(scoreTriggerOrigins({})).toEqual([]);
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (text) => {
        for (const origin of scoreTriggerOrigins({ SCORE_TRIGGER_ORIGINS: text })) expect(origin).toMatch(/^https:\/\//);
      }),
      { numRuns: 200 },
    );
  });
});

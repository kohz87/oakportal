import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { collapseCertificateEvents, type CertificateEventLine } from "./collapse-certificate-events";
import { certificateEventCells } from "./certificate-event-cells";

// Bugs (879e039b, 15b2b65d, 248711c8, 44): the certificate printed staff IPs, and runs of corrections by different people or from
// different addresses were folded into one line.
const at = fc.integer({ min: 1_700_000_000_000, max: 1_800_000_000_000 }).map((ms) => new Date(ms));
const event = fc.record(
  {
    at,
    label: fc.constantFrom("Draft edited", "Corrected email", "Link sent", "Signed"),
    who: fc.constantFrom("Mei Ling Tan", "Arun Nair", null),
    ip: fc.constantFrom("10.0.0.1", "10.0.0.2", null),
    staff: fc.boolean(),
    to: fc.boolean(),
    correction: fc.boolean(),
    draft: fc.boolean(),
    actor: fc.constantFrom("u1", "u2", null),
  },
  { requiredKeys: ["at", "label", "who", "ip"] },
) as fc.Arbitrary<CertificateEventLine>;

describe("certificateEventCells", () => {
  it("shows an IP only for events the signer did themselves", () => {
    fc.assert(
      fc.property(event, (e) => {
        const text = Object.values(certificateEventCells(e)).join(" ");
        if (e.ip && !e.staff && !e.to) expect(text).toContain("IP " + e.ip);
        else expect(text).not.toMatch(/IP |10\.0\.0\./);
        if (e.who && (e.staff || e.to)) expect(text).toContain("to " + e.who);
      }),
      { numRuns: 300 },
    );
  });
});

describe("collapseCertificateEvents", () => {
  it("only folds corrections, never loses a non-correction, and never folds across a different person, address or draft state", () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 12 }), (events) => {
        const out = collapseCertificateEvents(events);
        expect(out.length).toBeLessThanOrEqual(events.length);
        expect(out.filter((l) => !l.correction)).toHaveLength(events.filter((l) => !l.correction).length);
        // every folded line stands for a run of the same actor, address and draft state: replay the runs and compare
        let index = 0;
        for (const line of out) {
          const count = /\((\d+) changes\)$/.exec(line.label)?.[1];
          const size = count ? Number(count) : 1;
          const run = events.slice(index, index + size);
          expect(run).toHaveLength(size);
          for (const member of run) {
            expect(member.correction ?? false).toBe(line.correction ?? false);
            if (size > 1) {
              expect(member.who).toBe(line.who);
              expect(member.ip).toBe(line.ip);
              expect(member.actor ?? null).toBe(line.actor ?? null);
              expect(Boolean(member.draft)).toBe(Boolean(line.draft));
            }
          }
          index += size;
        }
        expect(index).toBe(events.length);
      }),
      { numRuns: 300 },
    );
  });
});

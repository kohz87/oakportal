import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SEND_STOP_REASONS } from "@/server/generation/signing/send-stop";
import { sendActions, type SendAction, type StopKind } from "./send-actions";

const KINDS: StopKind[] = [...SEND_STOP_REASONS, "unmade", "unknown"];
// What is wrong in each stop, and what each way on puts right by itself or lets the person put right. "again" alone puts nothing right: it helps only where the fault may be over.
const PUTS_RIGHT: Record<SendAction, readonly StopKind[]> = {
  open: ["blank", "unfinished", "places"],
  anew: ["gone", "file"],
  esign: ["places", "word"],
  emails: ["emails"],
  drafts: ["discarded"],
  restart: ["purged", "unmade"],
  // A lost answer or a fault of the moment is over by then.
  again: ["unknown"],
  leave: [],
};

describe("the ways on from a company that did not go out", () => {
  it("every stop has one that can succeed, and the company can always be left out", () => {
    fc.assert(
      fc.property(fc.constantFrom(...KINDS), (kind) => {
        const actions = sendActions(kind);
        expect(actions.some((action) => PUTS_RIGHT[action].includes(kind))).toBe(true);
        expect(actions.at(-1)).toBe("leave");
        // What was put right elsewhere is sent from here.
        if (actions.includes("open") || actions.includes("emails")) expect(actions).toContain("again");
        expect(new Set(actions).size).toBe(actions.length);
      }),
      { numRuns: 200 },
    );
  });
});

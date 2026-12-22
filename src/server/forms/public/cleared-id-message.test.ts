import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ID_NUMBER_MESSAGE } from "@/server/forms/id-number-messages";
import { idReasonOfError } from "@/server/forms/id-reason-of-error";
import { clearedIdMessage } from "./cleared-id-message";

describe("clearedIdMessage", () => {
  it("turns each refusal message into its code and back", () => {
    for (const message of Object.values(ID_NUMBER_MESSAGE)) {
      expect(clearedIdMessage({ cleared: true, reason: idReasonOfError(message) })).toBe(message);
    }
    expect(idReasonOfError("This question is required.")).toBeNull();
    expect(clearedIdMessage({ masked: "Not valid, asked again", cleared: true })).toBeNull();
  });

  it("property: whatever a draft holds, only one of the two fixed messages or nothing comes out", () => {
    const fixed: unknown[] = [null, ...Object.values(ID_NUMBER_MESSAGE)];
    fc.assert(
      fc.property(fc.oneof(fc.anything(), fc.record({ cleared: fc.boolean(), reason: fc.oneof(fc.string(), fc.constantFrom("toString", "__proto__", "invalid")) })), (held) => {
        expect(fixed).toContain(clearedIdMessage(held));
      }),
    );
  });
});

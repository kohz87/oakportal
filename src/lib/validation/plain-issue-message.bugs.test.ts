import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import "./install-zod-messages";

// Bugs (8371e32f, d34c80e5): the "too long" and "above/below" messages named the wrong number for inclusive and exclusive bounds,
// and a record key a person typed was echoed back in an error message.
function firstMessage(schema: z.ZodType, value: unknown): string | null {
  const result = schema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? "");
}

describe("plain zod messages", () => {
  it("names the first rejected length for a string maximum: the max itself passes, one more fails with max + 1 in the message", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 400 }), (max) => {
        const schema = z.string().max(max);
        expect(firstMessage(schema, "a".repeat(max))).toBeNull();
        const message = firstMessage(schema, "a".repeat(max + 1));
        expect(message).toBe("Too long: keep it under " + (max + 1) + " characters.");
      }),
    );
  });

  it("says above N and below N for exclusive number bounds, and at least N or N or less for inclusive ones", () => {
    fc.assert(
      fc.property(fc.integer({ min: -1000, max: 1000 }), (n) => {
        expect(firstMessage(z.number().gt(n), n)).toBe("Enter a number above " + n + ".");
        expect(firstMessage(z.number().lt(n), n)).toBe("Enter a number below " + n + ".");
        expect(firstMessage(z.number().min(n), n - 1)).toBe("Enter a number of at least " + n + ".");
        expect(firstMessage(z.number().max(n), n + 1)).toBe("Enter a number of " + n + " or less.");
        expect(firstMessage(z.number().gt(n), n + 1)).toBeNull();
      }),
    );
  });

  it("never echoes a typed record key into a message", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9]{8,20}$/), (key) => {
        const schema = z.record(z.enum(["alpha", "beta"]), z.string());
        const result = schema.safeParse({ [key]: "x" });
        expect(result.success).toBe(false);
        if (!result.success) for (const issue of result.error.issues) expect(issue.message).not.toContain(key);
      }),
    );
  });
});

import { describe, expect, it } from "vitest";
import { sessionLapsed } from "./session-lapsed";

describe("sessionLapsed", () => {
  const session = (state: string, consentedAt: Date | null) => ({ state, recipient: { consentedAt } }) as unknown as Parameters<typeof sessionLapsed>[0];
  it("is true only when the code is asked for after consent", () => {
    expect(sessionLapsed(session("code", new Date()))).toBe(true);
    expect(sessionLapsed(session("code", null))).toBe(false);
    expect(sessionLapsed(session("sign", new Date()))).toBe(false);
  });
});

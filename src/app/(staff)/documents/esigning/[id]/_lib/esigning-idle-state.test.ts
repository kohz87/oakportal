import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IDLE_ESIGNING_STATE } from "./esigning-idle-state";

describe("IDLE_ESIGNING_STATE", () => {
  it("is the quiet starting state", () => {
    expect(IDLE_ESIGNING_STATE).toEqual({ ok: true });
  });
  it("lives in a file that pulls in no server-side helpers, so client components can import it", () => {
    const source = readFileSync(new URL("./esigning-idle-state.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/error-to-form|logger/);
    const old = readFileSync(new URL("./esigning-action-state.ts", import.meta.url), "utf8");
    expect(old).not.toContain("IDLE_ESIGNING_STATE");
  });
});

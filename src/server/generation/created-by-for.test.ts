import { describe, expect, it } from "vitest";
import { makeAutomationCtx } from "@/lib/ctx/make-automation-ctx";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { createdByFor } from "./created-by-for";

const PERSON = { userId: "ZZ-USER-1", workspaceId: "ZZ-WS", roleId: null, actor: "person" as const, channel: "portal" as const };

describe("createdByFor", () => {
  it("uses the person in the session", () => {
    expect(createdByFor(PERSON)).toBe("ZZ-USER-1");
  });

  it("uses the member an automation step acts for", () => {
    const ctx = makeAutomationCtx("ZZ-WS", { id: "ZZ-AUTO", name: "ZZ UX TEST", ownerUserId: "ZZ-OWNER" }, "ZZ-RUN", []);
    expect(createdByFor(ctx)).toBe("ZZ-OWNER");
  });

  it("refuses a system ctx that no automation step made", () => {
    expect(() => createdByFor(makeSystemCtx("ZZ-WS", "ZZ UX TEST", []))).toThrow();
  });

  it("refuses a copy of an automation step's ctx", () => {
    const ctx = makeAutomationCtx("ZZ-WS", { id: "ZZ-AUTO", name: "ZZ UX TEST", ownerUserId: "ZZ-OWNER" }, "ZZ-RUN", []);
    expect(() => createdByFor({ ...ctx })).toThrow();
  });
});

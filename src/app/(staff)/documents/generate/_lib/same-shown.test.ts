import { describe, expect, it } from "vitest";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sameShown } from "./same-shown";

const live = (value: string, at: string, text = "ZZ words"): LiveDocument =>
  ({ doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] }, state: { v: 1, fields: { at: { value, type: "text", at, byId: null }, name: { value: "ZZ", at, byId: at } } } }) as unknown as LiveDocument;

describe("sameShown", () => {
  it("does not mind when a value was read, only what it is", () => {
    expect(sameShown(live("1 ZZ Road", "2026-12-23T01:00:00Z"), live("1 ZZ Road", "2026-12-23T02:00:00Z"))).toBe(true);
    // A question may itself be called "at".
    expect(sameShown(live("1 ZZ Road", "2026-12-23T01:00:00Z"), live("2 ZZ Road", "2026-12-23T01:00:00Z"))).toBe(false);
    expect(sameShown(live("1 ZZ Road", "2026-12-23T01:00:00Z"), live("1 ZZ Road", "2026-12-23T01:00:00Z", "ZZ other words"))).toBe(false);
  });
});

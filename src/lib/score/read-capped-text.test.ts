import { describe, expect, it } from "vitest";
import { readCappedText } from "./read-capped-text";

describe("readCappedText", () => {
  it("reads a short body whole", async () => {
    expect(await readCappedText(new Response("hello"), 1024)).toBe("hello");
  });

  it("stops at the limit", async () => {
    expect((await readCappedText(new Response("x".repeat(5000)), 100)).length).toBe(100);
  });

  it("returns empty text for no body", async () => {
    expect(await readCappedText(new Response(null, { status: 204 }), 100)).toBe("");
  });
});

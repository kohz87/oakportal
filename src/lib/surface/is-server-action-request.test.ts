import { describe, expect, it } from "vitest";
import { isServerActionRequest } from "./is-server-action-request";

describe("isServerActionRequest", () => {
  it("is true when the next-action header is present, whatever its case", () => {
    expect(isServerActionRequest(new Headers({ "Next-Action": "abc123" }))).toBe(true);
    expect(isServerActionRequest(new Headers({ "next-action": "abc123" }))).toBe(true);
  });

  it("is true for a text/x-component content type, with or without parameters", () => {
    expect(isServerActionRequest(new Headers({ "Content-Type": "text/x-component" }))).toBe(true);
    expect(isServerActionRequest(new Headers({ "content-type": "Text/X-Component; charset=utf-8" }))).toBe(true);
  });

  it("is false for ordinary requests", () => {
    expect(isServerActionRequest(new Headers())).toBe(false);
    expect(isServerActionRequest(new Headers({ "content-type": "application/json" }))).toBe(false);
    expect(isServerActionRequest(new Headers({ accept: "text/html" }))).toBe(false);
  });
});

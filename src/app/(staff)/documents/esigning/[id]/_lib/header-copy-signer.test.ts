import { describe, expect, it } from "vitest";
import { headerCopySigner } from "./header-copy-signer";

type Row = { id: string; type: string; status: string; linkAvailable: boolean };
const row = (id: string, over: Partial<Row> = {}): Row => ({ id, type: "SIGNER", status: "NOTIFIED", linkAvailable: true, ...over });

describe("the header copy button", () => {
  it("names the one waiting signer who has a link, even with a queued signer after them", () => {
    const waiting = row("a");
    const queued = row("b", { status: "QUEUED", linkAvailable: false });
    expect(headerCopySigner([waiting, queued])).toBe(waiting);
  });

  it("names no one when two signers are waiting, even if only one has a link", () => {
    expect(headerCopySigner([row("a"), row("b", { linkAvailable: false })])).toBeNull();
  });

  it("names no one when the one waiting signer has no link", () => {
    expect(headerCopySigner([row("a", { linkAvailable: false }), row("b", { status: "QUEUED", linkAvailable: false })])).toBeNull();
  });

  it("names no one when only queued or signed signers remain", () => {
    expect(headerCopySigner([row("a", { status: "QUEUED" }), row("b", { status: "SIGNED" })])).toBeNull();
  });
});

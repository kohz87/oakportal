import { describe, expect, it } from "vitest";
import { finishText } from "./finish-text";

const facts = { phase: "waiting" as const, othersLeft: 1, copyByEmail: false, senderName: "Made Up Sender" };

describe("finishText", () => {
  it("promises an email only when the sending code plans one", () => {
    expect(finishText({ ...facts, phase: "waiting", copyByEmail: false }).next).not.toContain("email");
    expect(finishText({ ...facts, phase: "waiting", copyByEmail: true }).next).toContain("We will email you a copy");
    expect(finishText({ ...facts, phase: "ready", copyByEmail: false }).next).not.toContain("email");
    expect(finishText({ ...facts, phase: "preparing", copyByEmail: false }).next).not.toContain("email");
  });

  it("uses singular and plural for the others still to sign", () => {
    expect(finishText({ ...facts, othersLeft: 0 }).others).toBe("Everyone has signed");
    expect(finishText({ ...facts, othersLeft: 1 }).others).toBe("1 other person still to sign");
    expect(finishText({ ...facts, othersLeft: 3 }).others).toBe("3 other people still to sign");
  });

  it("never blames the signer when the files fail", () => {
    const { next } = finishText({ ...facts, phase: "failed" });
    expect(next).toContain("Your signature is recorded");
    expect(next).not.toMatch(/you (did|forgot|must|need to fix)/i);
  });

  it("names the sender only as given, else the person who sent it", () => {
    expect(finishText({ ...facts, senderName: null }).next).toContain("the person who sent it");
    expect(finishText({ ...facts, senderName: "Made Up Sender" }).next).toContain("Made Up Sender");
  });
});

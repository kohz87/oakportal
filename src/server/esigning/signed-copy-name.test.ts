import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { signedCopyName } from "./signed-copy-name";

describe("signedCopyName", () => {
  it("says signed, or sent for reading when nobody signed on it", () => {
    expect(signedCopyName("Lease.PDF")).toBe("Lease (signed).pdf");
    expect(signedCopyName("Fee table.pdf", false)).toBe("Fee table (sent for reading).pdf");
  });

  it("drops the mark of an earlier time it went along for reading", () => {
    expect(signedCopyName("ZZ Resolution (sent for reading).pdf")).toBe("ZZ Resolution (signed).pdf");
    expect(signedCopyName("ZZ Resolution (sent for reading).pdf", false)).toBe("ZZ Resolution (sent for reading).pdf");
  });

  it("never says both, and says the same however often the file came back for reading", () => {
    fc.assert(
      fc.property(fc.string(), fc.nat(4), fc.boolean(), (title, times, signed) => {
        let name = title + ".pdf";
        for (let at = 0; at < times; at += 1) name = signedCopyName(name, false);
        expect(signedCopyName(name, signed)).toBe(signedCopyName(title + ".pdf", signed));
      }),
    );
  });
});

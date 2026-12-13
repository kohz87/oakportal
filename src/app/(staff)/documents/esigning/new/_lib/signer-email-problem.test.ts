import { describe, expect, it } from "vitest";
import { signerEmailProblem } from "./signer-email-problem";

const of = (length: number) => "a".repeat(64) + "@" + ("b".repeat(60) + ".").repeat(3).slice(0, length - 73) + ".example";

describe("signerEmailProblem", () => {
  it("takes an ordinary address and refuses what the server would refuse", () => {
    expect(signerEmailProblem(" mei.ling@kopi.example ", "Bad.")).toBeNull();
    expect(signerEmailProblem("josé@kopi.example", "Bad.")).toBe("Bad.");
    expect(signerEmailProblem("mei@kopi", "Bad.")).toBe("Bad.");
  });

  it("says when an address is longer than Contacts accepts", () => {
    expect(of(200)).toHaveLength(200);
    expect(signerEmailProblem(of(200), "Bad.")).toBeNull();
    expect(signerEmailProblem(of(201), "Bad.")).toBe("Use an email of 200 characters or fewer.");
  });
});

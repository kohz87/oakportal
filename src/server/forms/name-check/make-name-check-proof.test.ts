import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isNameCheckProofValid } from "./is-name-check-proof-valid";
import { makeNameCheckProof } from "./make-name-check-proof";
import { normalizeCompanyName } from "./normalize-company-name";

// The proof is keyed from ENCRYPTION_KEY, so the test sets a fixed key of its own.
process.env.ENCRYPTION_KEY = "cd".repeat(32);

const NOW = Date.UTC(2026, 11, 22, 3, 0, 0);
const HOUR = 60 * 60 * 1000;
const base = { formId: "form-1", fieldKey: "company_name", name: "ZZUXTEST PTE LTD", nowMs: NOW };

function check(over: Partial<typeof base> & { proof: string; nowMs?: number }): boolean {
  return isNameCheckProofValid({ ...base, ...over });
}

describe("makeNameCheckProof and isNameCheckProofValid", () => {
  it("accepts its own proof for the same form, question and name", () => {
    const proof = makeNameCheckProof(base);
    expect(check({ proof })).toBe(true);
  });

  it("treats spacing around and inside the name as the same name", () => {
    const proof = makeNameCheckProof(base);
    expect(check({ proof, name: "  ZZUXTEST   PTE LTD " })).toBe(true);
  });

  it("refuses a proof for another form, another question, or another name", () => {
    const proof = makeNameCheckProof(base);
    expect(check({ proof, formId: "form-2" })).toBe(false);
    expect(check({ proof, fieldKey: "other_company" })).toBe(false);
    expect(check({ proof, name: "ZZUXTEST HOLDINGS PTE LTD" })).toBe(false);
  });

  it("refuses a proof after 24 hours, and accepts one just before", () => {
    const proof = makeNameCheckProof(base);
    expect(check({ proof, nowMs: NOW + 23 * HOUR })).toBe(true);
    expect(check({ proof, nowMs: NOW + 25 * HOUR })).toBe(false);
  });

  it("refuses a proof whose expiry was moved on by hand", () => {
    const proof = makeNameCheckProof(base);
    const [seconds, mac] = proof.split(".");
    const moved = String(Number(seconds) + 3600) + "." + mac;
    expect(check({ proof: moved })).toBe(false);
  });

  it("refuses an empty, malformed or unrelated value, and never throws", () => {
    for (const proof of ["", ".", "abc", "12.", ".abc", "not.a.proof", "999999999999999999999999.x"]) {
      expect(() => check({ proof })).not.toThrow();
      expect(check({ proof })).toBe(false);
    }
  });

  it("gives a different proof for each form, question and name", () => {
    const proofs = new Set([
      makeNameCheckProof(base),
      makeNameCheckProof({ ...base, formId: "form-2" }),
      makeNameCheckProof({ ...base, fieldKey: "other_company" }),
      makeNameCheckProof({ ...base, name: "ZZUXTEST HOLDINGS" }),
    ]);
    expect(proofs.size).toBe(4);
  });

  it("passes exactly the form, question and name it was made for, whatever they are", () => {
    const part = fc.string({ maxLength: 40 });
    const made = fc.record({ formId: part, fieldKey: part, name: part });
    fc.assert(
      fc.property(made, made, (one, other) => {
        const proof = makeNameCheckProof({ ...one, nowMs: NOW });
        const same = one.formId === other.formId && one.fieldKey === other.fieldKey && normalizeCompanyName(one.name) === normalizeCompanyName(other.name);
        expect(isNameCheckProofValid({ proof, ...one, nowMs: NOW })).toBe(true);
        expect(isNameCheckProofValid({ proof, ...other, nowMs: NOW })).toBe(same);
      }),
    );
  });
});

import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { assertSignerEmails } from "@/server/generation/signing/assert-signer-emails";
import { openableEmails } from "@/server/generation/signing/openable-emails";
import { sendSummary } from "./send-summary";
import { signerEmailProblems } from "./signer-email-problems";
import type { SignPlan } from "./use-sign-plans";

const email = fc.oneof(fc.constantFrom("", " ", "zz.a@example.com", "ZZ.A@example.com ", "zz.b@example.com", "no address", "a@b", "zz@example"), fc.emailAddress(), fc.string({ maxLength: 12 }));
const signers = fc.array(email, { maxLength: 5 }).map((all) => all.map((one, at) => ({ key: "k" + at, name: "ZZ " + at, role: "Director", email: one, documentIds: ["d1"] })));
const plan = fc.record({ signers, blocked: fc.boolean() }).map(({ signers: people, blocked }): SignPlan => ({ signers: people, documents: [{ id: "d1", name: "ZZ", toRead: false }], problems: blocked ? ["ZZ nobody is named."] : [], word: [], seal: { documents: {}, signers: {} } }));

describe("what Send would do", () => {
  it("the page finds an email wrong exactly when the server refuses it", () => {
    fc.assert(
      fc.property(signers, (all) => {
        let refused = false;
        try {
          assertSignerEmails(all);
        } catch {
          refused = true;
        }
        expect(Object.keys(signerEmailProblems(all)).length > 0).toBe(refused);
      }),
    );
  });

  it("each company is either sent or left in e-signing, and the line counts every address once", () => {
    fc.assert(
      fc.property(fc.array(plan, { minLength: 1, maxLength: 5 }), fc.subarray(["c0", "c1", "c2", "c3", "c4"]), (plans, held) => {
        const ids = plans.map((_one, at) => "c" + at);
        const { loading, sends, waits, fix, line } = sendSummary(ids, (id) => plans[ids.indexOf(id)]!, { held });
        // Holding one back changes nothing for the others.
        expect(sends).toEqual(sendSummary(ids, (id) => plans[ids.indexOf(id)]!).sends.filter((id) => !held.includes(id)));
        expect(loading).toBe(false);
        expect([...sends, ...waits].sort()).toEqual(ids);
        const going = plans.filter((_one, at) => sends.includes(ids[at]!));
        for (const one of going) expect(one.problems).toEqual([]);
        expect(fix === null).toBe(going.every((one) => Object.keys(signerEmailProblems(one.signers)).length === 0));
        if (fix !== null || going.length === 0) return;
        const people = new Set(going.flatMap((one) => one.signers.map((signer) => signer.email.trim().toLowerCase()))).size;
        expect(line).toMatch(new RegExp("^" + going.length + " envelopes? go(es)? to " + people + " (person|people) by email\\."));
      }),
    );
  });

  it("with email off it says so instead", () => {
    const one: SignPlan = { signers: [{ key: "k", name: "ZZ", role: "Director", email: "zz@example.com", documentIds: ["d1"] }], documents: [], problems: [], word: [], seal: { documents: {}, signers: {} } };
    expect(sendSummary(["c1"], () => one, { mailOff: true }).line).toBe("1 envelope goes to 1 person. Email is not set up, so you copy their links.");
  });

  it("a company that is still being read holds Send back", () => {
    expect(sendSummary(["c1"], () => null)).toMatchObject({ loading: true, sends: [], waits: [] });
  });

  it("opened in e-signing, an address that is wrong or taken is left for e-signing to ask, and the others stay", () => {
    fc.assert(
      fc.property(signers, (all) => {
        const opened = openableEmails(all);
        const kept = opened.filter((one) => one.email !== "");
        expect(signerEmailProblems(kept)).toEqual({});
        for (const [at, one] of opened.entries()) expect(["", all[at]!.email.trim()]).toContain(one.email);
        if (Object.keys(signerEmailProblems(all)).length === 0) expect(kept).toHaveLength(all.length);
      }),
    );
  });
});

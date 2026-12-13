import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { planCompletionCopies, type CopyPlanInput } from "./plan-completion-copies";

// Made-up addresses only. Each one is mangled with random case and surrounding spaces, so "the same address" means the same
// address after trim and lower-casing, as the planner compares it.
const POOL = ["ravi@kopi.example", "mei.ling@kopi.example", "accounts@kopi.example", "audit@kopi.example", "sales@kopi.example"];
const key = (email: string) => email.trim().toLowerCase();

const mangled = fc
  .record({
    base: fc.constantFrom(...POOL),
    caseFlags: fc.array(fc.boolean(), { maxLength: 40 }),
    pad: fc.constantFrom("", " ", "  "),
  })
  .map(({ base, caseFlags, pad }) => {
    const cased = [...base].map((ch, i) => (caseFlags[i] ? ch.toUpperCase() : ch)).join("");
    return pad + cased + pad;
  });

const recipientArb = fc.record({
  email: fc.option(mangled, { nil: null }),
  type: fc.constantFrom("SIGNER", "CC"),
  removed: fc.option(fc.date(), { nil: null }),
});

// The generated values before ids are added (see toPlanInput).
interface RawInput {
  recipients: { email: string | null; type: "SIGNER" | "CC"; removed: Date | null }[];
  documents: ("EVERYONE" | "SIGNERS_ONLY")[];
  assignmentPairs: [number, number][];
  extras: string[];
  sender: string | null;
  notifySigners: boolean;
  copyCc: boolean;
}

const inputArb: fc.Arbitrary<RawInput> = fc.record({
  recipients: fc.array(recipientArb, { maxLength: 6 }),
  documents: fc.array(fc.constantFrom("EVERYONE", "SIGNERS_ONLY"), { minLength: 1, maxLength: 4 }),
  assignmentPairs: fc.array(fc.tuple(fc.nat({ max: 5 }), fc.nat({ max: 3 })), { maxLength: 12 }),
  extras: fc.array(mangled, { maxLength: 3 }),
  sender: fc.option(mangled, { nil: null }),
  notifySigners: fc.boolean(),
  copyCc: fc.boolean(),
});

// Builds the planner input from the generated values, with ids made here so every recipient and document has one.
function toPlanInput(raw: RawInput): CopyPlanInput {
  const recipients = raw.recipients.map((r, i) => ({ id: "r" + i, name: "Person " + i, email: r.email, type: r.type, removedAt: r.removed }));
  const documents = raw.documents.map((visibility, i) => ({ id: "d" + i, visibility }));
  const assignments = recipients.length === 0 || documents.length === 0
    ? []
    : raw.assignmentPairs.map(([r, d]) => ({ recipientId: "r" + (r % recipients.length), documentId: "d" + (d % documents.length) }));
  return {
    notifySignersOnCompletion: raw.notifySigners,
    copyCcOnCompletion: raw.copyCc,
    completionCopyEmails: raw.extras,
    recipients,
    documents,
    assignments,
    sender: raw.sender === null ? null : { name: "Sender Person", email: raw.sender },
  };
}

// What each address may see, worked out from the inputs alone (not by calling the planner's helpers).
function oracle(input: CopyPlanInput) {
  const everyone = input.documents.filter((d) => d.visibility === "EVERYONE").map((d) => d.id);
  const wantedRecipients = input.recipients.filter((r) => r.email && !r.removedAt && (r.type === "SIGNER" ? input.notifySignersOnCompletion : input.copyCcOnCompletion));
  const signerDocs = new Map<string, Set<string>>();
  for (const r of wantedRecipients) {
    if (r.type !== "SIGNER") continue;
    const k = key(r.email!);
    const set = signerDocs.get(k) ?? new Set<string>();
    for (const a of input.assignments) if (a.recipientId === r.id) set.add(a.documentId);
    signerDocs.set(k, set);
  }
  const allowed = new Map<string, Set<string>>();
  const addAllowed = (email: string, documentIds: string[]) => {
    const set = allowed.get(key(email)) ?? new Set<string>();
    documentIds.forEach((id) => set.add(id));
    allowed.set(key(email), set);
  };
  for (const r of wantedRecipients) {
    const signedHere = r.type === "SIGNER" ? [...(signerDocs.get(key(r.email!)) ?? [])] : [];
    const signersOnly = r.type === "SIGNER" ? signedHere.filter((id) => input.documents.find((d) => d.id === id)?.visibility === "SIGNERS_ONLY") : [];
    addAllowed(r.email!, [...everyone, ...signersOnly]);
  }
  for (const extra of input.completionCopyEmails) addAllowed(extra, everyone);
  const expectedAddresses = new Set([...allowed.keys()]);
  if (input.sender) expectedAddresses.add(key(input.sender.email));
  return { allowed, expectedAddresses, allDocs: input.documents.map((d) => d.id) };
}

describe("planCompletionCopies, over random recipients, copies, extras and sender", () => {
  it("mails each address once, to the sender always, and only shows each address documents it may see", () => {
    fc.assert(
      fc.property(inputArb, (raw) => {
        const input = toPlanInput(raw);
        const plan = planCompletionCopies(input);
        const expected = oracle(input);

        // 1. No address is mailed twice.
        const keys = plan.map((copy) => key(copy.email));
        expect(new Set(keys).size).toBe(keys.length);

        // 2. A sender is always included, once, with every document.
        if (input.sender) {
          const copies = plan.filter((copy) => key(copy.email) === key(input.sender!.email));
          expect(copies).toHaveLength(1);
          expect(copies[0]!.isSender).toBe(true);
          expect(copies[0]!.documentIds).toEqual(expected.allDocs);
        }

        // 3. Everyone else only gets documents they may see.
        for (const copy of plan) {
          if (copy.isSender) continue;
          const may = expected.allowed.get(key(copy.email)) ?? new Set<string>();
          expect(copy.documentIds.every((id) => may.has(id))).toBe(true);
        }

        // 4. Exactly the expected addresses are mailed.
        expect(new Set(keys)).toEqual(expected.expectedAddresses);

        // 5. Document ids follow document order, without repeats.
        for (const copy of plan) {
          expect(copy.documentIds).toEqual(expected.allDocs.filter((id) => copy.documentIds.includes(id)));
        }
      }),
      { numRuns: 500 },
    );
  });
});

import { describe, expect, it } from "vitest";
import { documentIdsForCopy } from "./document-ids-for-copy";
import { planCompletionCopies } from "./plan-completion-copies";

const documents = [
  { id: "d1", visibility: "EVERYONE" },
  { id: "d2", visibility: "SIGNERS_ONLY" },
];
const assignments = [
  { recipientId: "mei", documentId: "d1" },
  { recipientId: "mei", documentId: "d2" },
  { recipientId: "ravi", documentId: "d1" },
];

describe("documentIdsForCopy", () => {
  it("gives signers-only documents to the signers who sign them", () => {
    expect(documentIdsForCopy({ id: "mei", type: "SIGNER" }, documents, assignments)).toEqual(["d1", "d2"]);
    expect(documentIdsForCopy({ id: "ravi", type: "SIGNER" }, documents, assignments)).toEqual(["d1"]);
  });
  it("keeps signers-only documents from CC recipients and extra addresses", () => {
    expect(documentIdsForCopy({ id: "cc", type: "CC" }, documents, assignments)).toEqual(["d1"]);
    expect(documentIdsForCopy(null, documents, assignments)).toEqual(["d1"]);
  });
});

describe("planCompletionCopies", () => {
  const base = {
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    completionCopyEmails: ["Accounts@Kopi.example"],
    documents,
    assignments,
    sender: null,
    recipients: [
      { id: "mei", name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", removedAt: null },
      { id: "ravi", name: "Ravi Kumar", email: "ravi@kopi.example", type: "SIGNER", removedAt: null },
      { id: "cc", name: "Copy desk", email: "accounts@kopi.example", type: "CC", removedAt: null },
      { id: "gone", name: "Gone", email: "gone@kopi.example", type: "SIGNER", removedAt: new Date() },
    ],
  };
  it("plans one mail per address, skips removed recipients and merges duplicates", () => {
    const plan = planCompletionCopies(base);
    expect(plan.map((p) => p.email)).toEqual(["mei.ling@kopi.example", "ravi@kopi.example", "accounts@kopi.example"]);
    expect(plan.find((p) => p.email === "mei.ling@kopi.example")?.documentIds).toEqual(["d1", "d2"]);
    expect(plan.find((p) => p.email === "accounts@kopi.example")?.documentIds).toEqual(["d1"]);
  });
  it("says which recipient each mail is for, and none for an extra address", () => {
    const plan = planCompletionCopies({ ...base, completionCopyEmails: ["Accounts@Kopi.example", "audit@kopi.example"] });
    expect(plan.map((p) => p.recipientId)).toEqual(["mei", "ravi", "cc", null]);
  });
  it("always mails the sender every document, even with every switch off", () => {
    const sender = { name: "Priya Nair", email: "priya@kopi.example" };
    const plan = planCompletionCopies({ ...base, sender, notifySignersOnCompletion: false, copyCcOnCompletion: false, completionCopyEmails: [] });
    expect(plan).toEqual([{ email: sender.email, name: sender.name, names: [], recipientId: null, documentIds: ["d1", "d2"], isSender: true }]);
  });
  it("gives a sender who is also a recipient one mail, matched without case, with every document", () => {
    const plan = planCompletionCopies({ ...base, sender: { name: "Priya Nair", email: "RAVI@kopi.example" } });
    expect(plan).toHaveLength(3);
    expect(plan[1]).toEqual({ email: "ravi@kopi.example", name: "Ravi Kumar", names: ["Ravi Kumar"], recipientId: "ravi", documentIds: ["d1", "d2"], isSender: true });
  });
  it("respects the notify and CC switches", () => {
    const plan = planCompletionCopies({ ...base, notifySignersOnCompletion: false, copyCcOnCompletion: false, completionCopyEmails: [] });
    expect(plan).toEqual([]);
  });

  it("names everyone who shares one mail", () => {
    const shared = base.recipients.find((r) => r.email)!;
    const plan = planCompletionCopies({ ...base, recipients: [shared, { ...shared, id: "other", name: "Second Person" }], completionCopyEmails: [] });
    expect(plan).toHaveLength(1);
    expect(plan[0]?.names).toEqual([shared.name, "Second Person"]);
  });
});

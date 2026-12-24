import { describe, expect, it } from "vitest";
import { describeProposal, type DescribableProposal } from "./describe-proposal";
import { proposalAboutRef } from "./proposal-about-ref";

const row = (over: Partial<DescribableProposal>): DescribableProposal => ({ title: null, resource: "tasks", companyId: null, contactId: null, changes: {}, ...over });
const shown = (over: Partial<DescribableProposal>, fields: { currentValue?: unknown; incomingValue: unknown }[] = []) => {
  const { heading, lines } = describeProposal(row(over), fields);
  return { heading, rows: Object.fromEntries(lines.map((line) => [line.label, line.parts])) };
};

describe("an agent's proposal in plain words", () => {
  it("a new task: what it is in the heading, then only the rows a person needs", () => {
    const changes = { op: "createTask", title: "Hold the FY2025 AGM", companyId: "cmxcompany", dueDate: "2026-12-31T00:00:00.000Z", priority: "MEDIUM", internal: false, description: null };
    expect(shown({ changes })).toEqual({
      heading: "New task: Hold the FY2025 AGM",
      rows: { Company: [{ kind: "company", id: "cmxcompany" }], Priority: ["Medium"], "Due date": ["31 Dec 2026"] },
    });
    expect(proposalAboutRef(row({ changes }))).toEqual({ kind: "company", id: "cmxcompany" });
  });
  it("an internal task says so where the company would stand", () => {
    const changes = { op: "createTask", title: "ZZ UX TEST", internal: true };
    expect(shown({ changes }).rows).toEqual({ Company: ["None, an internal task"] });
    expect(proposalAboutRef(row({ changes }))).toBe("Internal task, no company");
    // With a company the mark changes nothing, so the Company row says it all.
    expect(shown({ changes: { ...changes, companyId: "c1" } }).rows).toEqual({ Company: [{ kind: "company", id: "c1" }] });
    // A company a person linked to the item does not reach the task, so the task is still said to have none.
    expect(shown({ companyId: "c9", changes }).rows).toEqual({ Company: ["None, an internal task"], "Linked to company": [{ kind: "company", id: "c9" }] });
  });
  it("a logged email: its text stays exactly as the agent wrote it", () => {
    const body = "<b>URGENT_NOW</b> [x](javascript:alert(1))\n2026-12-31";
    const { heading, rows } = shown({
      resource: "communication",
      changes: { companyId: "c1", channel: "EMAIL_CHANNEL", direction: "INBOUND", subject: "Accounts", body, fromEmail: "mei@kopilane.example", toEmails: [], sentAt: "2026-12-24T02:00:00.000Z" },
    });
    expect(heading).toBe("Log an email: Accounts");
    expect(rows).toEqual({
      Company: [{ kind: "company", id: "c1" }],
      Text: [body],
      "From (sender address)": ["mei@kopilane.example"],
      Channel: ["Email"],
      Direction: ["Inbound"],
      "Date and time": ["24 Dec 2026, 10:00"],
    });
  });
  it("says a day in a billing title in the app's format, and leaves an agent's own title alone", () => {
    expect(shown({ title: "Move Kopi, Payroll, expected 2026-12-31 to 2027-01-31", resource: "billing", changes: { op: "deferOccurrence" } }).heading).toBe("Move Kopi, Payroll, expected 31 Dec 2026 to 31 Jan 2027");
    expect(shown({ changes: { op: "createTask", title: "Pack 2026-12-31" } }).heading).toBe("New task: Pack 2026-12-31");
  });
  it("shows a day that does not exist as it was given", () => {
    expect(shown({ changes: { op: "createTask", title: "T", madeUp: "2026-02-31", dueDate: "2026-02-31T00:00:00.000Z", at: "2026-02-31T10:00:00Z" } }).rows).toEqual({
      "Made up": ["2026-02-31"], "Due date": ["2026-02-31T00:00:00.000Z"], At: ["2026-02-31T10:00:00Z"],
    });
    expect(shown({ title: "Move Kopi to 2026-02-31", resource: "billing", changes: { op: "deferOccurrence" } }).heading).toBe("Move Kopi to 2026-02-31");
  });
  it("a correction shows what the reading's rows cannot: a value of another kind, a key it does not have", () => {
    const { rows } = shown({ resource: "vault", changes: { op: "financialUpdate", patch: { total: "5.00", vendorName: 7, paidBy: "Mei" } } });
    expect(rows).toMatchObject({ Total: ["5.00"], "Change: vendor name": ["7"], "Change: paid by": ["Mei"] });
    expect(rows).not.toHaveProperty("Change: total");
  });
  it("a contact merge shows why, which no field row says", () => {
    const { rows } = shown({ title: "Merge contacts into Mei", resource: "contacts", changes: { op: "mergeContacts", masterContactId: "a", sourceContactIds: ["b", "c"], matchingReasons: ["Same email"], snapshot: { ids: ["a"], version: "x" } } }, [{ incomingValue: {} }]);
    expect(rows).toEqual({ "Contact to keep": [{ kind: "contact", id: "a" }], "Merged into it": [{ kind: "contact", id: "b" }, { kind: "contact", id: "c" }], "Why they match": ["Same email"] });
  });
  it("a reason shows unless a field row already gives it", () => {
    const changes = { op: "taskStatusChange", taskId: "t", action: "pause", fromStatus: "IN_PROGRESS", reason: "Client away" };
    expect(shown({ title: "Task status: x", changes }, [{ incomingValue: "PAUSED", currentValue: "IN_PROGRESS" }]).rows).toEqual({ Task: [{ kind: "task", id: "t" }], Reason: ["Client away"] });
    expect(shown({ title: "Task status: x", changes }, [{ incomingValue: "PAUSED", currentValue: "IN_PROGRESS" }, { incomingValue: "Client away" }]).rows).not.toHaveProperty("Reason");
  });
  it("shows what it does not know under a readable label, inside groups too, and a cleared value as None", () => {
    expect(shown({ changes: { op: "updateTask", taskId: "t", patch: { dueDate: null, ownerId: "u" }, budgetCode: "AB_12" } })).toEqual({
      heading: "Update task",
      rows: { Task: [{ kind: "task", id: "t" }], "Change: due date": ["None"], "Change: owner": [{ kind: "member", id: "u" }], "Budget code": ["AB_12"] },
    });
  });
  it("shows the company the item is linked to when a person linked another one", () => {
    expect(shown({ companyId: "other", changes: { op: "createTask", title: "T", companyId: "c1" } }).rows).toMatchObject({ Company: [{ id: "c1" }], "Linked to company": [{ id: "other" }] });
  });
  it("masks ID numbers in the heading and the rows", () => {
    const { heading, rows } = shown({ changes: { op: "createTask", title: "Call S1234567D", description: "About S1234567D", passportNo: "X7654321" } });
    expect(JSON.stringify([heading, rows])).not.toMatch(/S1234567D|X7654321/);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";

// Unit tests with the database replaced by a small fake: the rules (who may link, what is written, what is audited, what intake does).
const h = vi.hoisted(() => ({
  perms: new Set<string>(),
  submission: { id: "s1" } as { id: string } | null,
  company: { id: "c1", name: "ZZ UX TEST Company" } as { id: string; name: string } | null,
  contact: { id: "k1", fullName: "ZZ UX TEST Contact" } as { id: string; fullName: string } | null,
  links: { companyId: null, contactId: null } as { companyId: string | null; contactId: string | null } | null,
  metadata: null as unknown,
  fallback: { companyId: null, contactId: null } as { companyId: string | null; contactId: string | null },
  proposal: null as { id: string } | null,
  updateMany: vi.fn(),
  audit: vi.fn(),
  linkProposal: vi.fn(),
}));

const tx = {
  $queryRaw: vi.fn(async () => (h.links ? [{ ...h.links, metadata: h.metadata }] : [])),
  formSubmission: { updateMany: h.updateMany },
};
const db = {
  formSubmission: { findFirst: vi.fn(async () => h.submission) },
  company: { findFirst: vi.fn(async () => h.company) },
  contact: { findFirst: vi.fn(async () => h.contact) },
  proposal: { findFirst: vi.fn(async () => h.proposal) },
  $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
};

vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => db }));
vi.mock("./load-response-links", () => ({
  loadResponseLinks: async () => new Map([["s1", h.fallback]]),
}));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) => h.perms.has(resource + ":" + action),
}));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: (...args: unknown[]) => h.audit(...args) }));
vi.mock("@/server/intake/link-proposal-record", () => ({ linkProposalRecord: (...args: unknown[]) => h.linkProposal(...args) }));

import { linkResponseRecord } from "./link-response-record";

const PERSON: Ctx = { userId: "u1", workspaceId: "ws1", roleId: "r1", actor: "person", channel: "portal" };

beforeEach(() => {
  vi.clearAllMocks();
  h.perms = new Set(["forms:update", "companies:read", "contacts:read"]);
  h.submission = { id: "s1" };
  h.company = { id: "c1", name: "ZZ UX TEST Company" };
  h.contact = { id: "k1", fullName: "ZZ UX TEST Contact" };
  h.links = { companyId: null, contactId: null };
  h.proposal = null;
  h.metadata = null;
  h.fallback = { companyId: null, contactId: null };
  h.updateMany.mockResolvedValue({ count: 1 });
});

describe("linkResponseRecord: who may link", () => {
  it("refuses an agent, whatever its grants", async () => {
    await expect(linkResponseRecord({ ...PERSON, actor: "agent" }, { submissionId: "s1", companyId: "c1" })).rejects.toBeInstanceOf(PermissionError);
    expect(h.updateMany).not.toHaveBeenCalled();
  });

  it("needs forms:update", async () => {
    h.perms.delete("forms:update");
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" })).rejects.toBeInstanceOf(PermissionError);
    expect(h.updateMany).not.toHaveBeenCalled();
  });

  it("needs companies:read to link a company", async () => {
    h.perms.delete("companies:read");
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" })).rejects.toBeInstanceOf(PermissionError);
    expect(h.updateMany).not.toHaveBeenCalled();
  });

  it("needs contacts:read to link a contact", async () => {
    h.perms.delete("contacts:read");
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", contactId: "k1" })).rejects.toBeInstanceOf(PermissionError);
    expect(h.updateMany).not.toHaveBeenCalled();
  });

  it("removing a link needs no read permission on the record", async () => {
    h.perms.delete("companies:read");
    h.links = { companyId: "c1", contactId: null };
    h.company = null;
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", companyId: null })).resolves.toEqual({ changed: true, intakeLinked: false, intakeSkipped: false });
  });
});

describe("linkResponseRecord: which records it accepts", () => {
  it("refuses a response that is not in this workspace or was deleted", async () => {
    h.submission = null;
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" })).rejects.toBeInstanceOf(NotFoundError);
    expect(h.updateMany).not.toHaveBeenCalled();
  });

  it("refuses a company that is deleted or in another workspace", async () => {
    h.company = null;
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" })).rejects.toThrow("That company was not found.");
    expect(h.updateMany).not.toHaveBeenCalled();
  });

  it("refuses a contact that is deleted or in another workspace", async () => {
    h.contact = null;
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", contactId: "k1" })).rejects.toThrow("That contact was not found.");
    expect(h.updateMany).not.toHaveBeenCalled();
  });
});

describe("linkResponseRecord: what it writes", () => {
  it("sets only the two links, never the stored answers", async () => {
    await linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" });
    const data = h.updateMany.mock.calls[0]![0].data;
    expect(Object.keys(data).sort()).toEqual(["companyId", "contactId"]);
  });

  it("links a company and audits the change before and after", async () => {
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" });
    expect(result).toEqual({ changed: true, intakeLinked: false, intakeSkipped: false });
    expect(h.updateMany).toHaveBeenCalledWith({ where: { id: "s1", workspaceId: "ws1" }, data: { companyId: "c1", contactId: null } });
    expect(h.audit).toHaveBeenCalledTimes(1);
    const [, , entry] = h.audit.mock.calls[0]!;
    expect(entry).toMatchObject({
      action: "FORM_RESPONSE_LINKED",
      resource: "forms",
      resourceId: "s1",
      before: { companyId: null, contactId: null },
      after: { companyId: "c1", contactId: null },
    });
    expect(entry.summary).toBe("Linked the response to a company");
  });

  it("removing a company keeps the contact link", async () => {
    h.links = { companyId: "c1", contactId: "k1" };
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: null });
    expect(result.changed).toBe(true);
    expect(h.updateMany.mock.calls[0]![0].data).toEqual({ companyId: null, contactId: "k1" });
    expect(h.audit.mock.calls[0]![2].summary).toBe("Removed the company link from the response");
  });

  it("changes nothing and writes no audit row when the link is already what was asked", async () => {
    h.links = { companyId: "c1", contactId: null };
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" });
    expect(result).toEqual({ changed: false, intakeLinked: false, intakeSkipped: false });
    expect(h.updateMany).not.toHaveBeenCalled();
    expect(h.audit).not.toHaveBeenCalled();
  });

  it("an unmapped response (no intake item) can be linked", async () => {
    h.proposal = null;
    await expect(linkResponseRecord(PERSON, { submissionId: "s1", contactId: "k1" })).resolves.toEqual({ changed: true, intakeLinked: false, intakeSkipped: false });
    expect(h.updateMany.mock.calls[0]![0].data).toEqual({ companyId: null, contactId: "k1" });
  });
});

describe("linkResponseRecord: pending intake", () => {
  it("links a pending intake item too when the person may approve intake", async () => {
    h.perms.add("intake:approve");
    h.proposal = { id: "p1" };
    h.linkProposal.mockResolvedValue({});
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" });
    expect(result).toEqual({ changed: true, intakeLinked: true, intakeSkipped: false });
    expect(h.linkProposal).toHaveBeenCalledWith(PERSON, { proposalId: "p1", companyId: "c1", contactId: undefined });
  });

  it("leaves intake alone without intake:approve", async () => {
    h.proposal = { id: "p1" };
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" });
    expect(result).toEqual({ changed: true, intakeLinked: false, intakeSkipped: true });
    expect(h.linkProposal).not.toHaveBeenCalled();
  });

  it("never changes intake when a link is removed", async () => {
    h.perms.add("intake:approve");
    h.proposal = { id: "p1" };
    h.links = { companyId: "c1", contactId: null };
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: null });
    expect(result).toEqual({ changed: true, intakeLinked: false, intakeSkipped: false });
    expect(h.linkProposal).not.toHaveBeenCalled();
  });

  it("a response link still saves when the intake item was decided meanwhile", async () => {
    h.perms.add("intake:approve");
    h.proposal = { id: "p1" };
    h.linkProposal.mockRejectedValue(new ConflictError("This item was already decided."));
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", contactId: "k1" });
    expect(result).toEqual({ changed: true, intakeLinked: false, intakeSkipped: true });
    expect(h.updateMany).toHaveBeenCalled();
  });
});

describe("linkResponseRecord: removing a link the response shows from elsewhere", () => {
  const written = () => h.updateMany.mock.calls.map(([args]) => args.data);

  it("remembers that the intake item's company was removed", async () => {
    h.fallback = { companyId: "c1", contactId: null };
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: null });
    expect(result.changed).toBe(true);
    expect(written()).toContainEqual(expect.objectContaining({ metadata: { removedLinks: { company: "c1" } } }));
    expect(h.audit).toHaveBeenCalledTimes(1);
  });

  it("linking again forgets the removal and keeps other metadata", async () => {
    h.metadata = { responseTags: ["zz"], removedLinks: { company: "c1" } };
    await linkResponseRecord(PERSON, { submissionId: "s1", companyId: "c1" });
    expect(written()).toContainEqual(expect.objectContaining({ metadata: { responseTags: ["zz"] } }));
  });

  it("remembers the newer record when one linked since the last removal is removed too", async () => {
    h.metadata = { removedLinks: { company: "c1" } };
    h.fallback = { companyId: "c2", contactId: null };
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", companyId: null });
    expect(result.changed).toBe(true);
    expect(written()).toContainEqual(expect.objectContaining({ metadata: { removedLinks: { company: "c2" } } }));
    expect(h.audit.mock.calls[0]![2]).toMatchObject({ before: { companyId: "c2" }, after: { companyId: null } });
  });

  it("hides the intake item's record when the response's own, different link is removed", async () => {
    h.links = { companyId: "c9", contactId: null };
    h.fallback = { companyId: "c1", contactId: null };
    await linkResponseRecord(PERSON, { submissionId: "s1", companyId: null });
    expect(written()).toContainEqual({ companyId: null, contactId: null, metadata: { removedLinks: { company: "c1" } } });
  });

  it("does nothing when there is no link to remove", async () => {
    const result = await linkResponseRecord(PERSON, { submissionId: "s1", contactId: null });
    expect(result.changed).toBe(false);
    expect(h.updateMany).not.toHaveBeenCalled();
    expect(h.audit).not.toHaveBeenCalled();
  });
});

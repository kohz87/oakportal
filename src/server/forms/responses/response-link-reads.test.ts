import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

// The list and one response must show the same link (NF13): the response's own, else the intake item's, else (contacts) the
// personal link's. The database is a small fake.
const h = vi.hoisted(() => ({
  perms: new Set<string>(),
  row: {} as Record<string, unknown>,
  proposals: [] as { sourceRef: string; companyId: string | null; contactId: string | null }[],
  formLinks: [] as { submissionId: string; contactId: string }[],
  liveContacts: [] as { id: string; fullName: string }[],
  where: [] as unknown[],
}));

const db = {
  form: { findFirst: vi.fn(async () => ({ id: "f1", title: "ZZ UX TEST Form", slug: "zz" })) },
  formField: { findMany: vi.fn(async () => []) },
  formSubmission: { findFirst: vi.fn(async () => h.row), findMany: vi.fn(async () => [h.row]) },
  company: { findMany: vi.fn(async () => [{ id: "c1", name: "ZZ UX TEST Intake Co" }, { id: "c2", name: "ZZ UX TEST Own Co" }]) },
  contact: { findMany: vi.fn(async () => h.liveContacts) },
  proposal: { findMany: vi.fn(async () => h.proposals), findFirst: vi.fn(async () => null) },
  contactFormLink: { findMany: vi.fn(async () => h.formLinks) },
};

vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => db }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => {} }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) => h.perms.has(resource + ":" + action),
}));
vi.mock("../load-form-or-throw", () => ({ loadFormOrThrow: async () => ({ id: "f1", title: "ZZ UX TEST Form", slug: "zz", settings: null }) }));
vi.mock("./find-matching-ids", () => ({
  findMatchingIds: async (_ctx: unknown, where: unknown) => {
    h.where.push(where);
    return { ids: ["s1"], total: 1 };
  },
}));
vi.mock("./load-attachment-rows", () => ({ loadAttachmentRows: async () => new Map() }));
vi.mock("../list-submission-uploads", () => ({ listSubmissionUploads: async () => [] }));
vi.mock("../resolve-preset-options", () => ({ resolvePresetOptions: async (_ctx: unknown, fields: unknown) => fields }));

import { getSubmission } from "../get-submission";
import { listSubmissions } from "../list-submissions";

const CTX: Ctx = { userId: "u1", workspaceId: "ws1", roleId: "r1", actor: "person", channel: "portal" };
const ONE = { formId: "f1", submissionId: "s1" };

beforeEach(() => {
  h.perms = new Set(["companies:read", "contacts:read"]);
  h.row = { id: "s1", companyId: null, contactId: null, answers: {}, metadata: null, submittedAt: new Date("2026-12-01T00:00:00Z"), respondentName: null, respondentEmail: null, hasUnresolvedAiWarning: false };
  h.proposals = [];
  h.formLinks = [];
  h.liveContacts = [{ id: "k1", fullName: "ZZ UX TEST Intake Person" }, { id: "k2", fullName: "ZZ UX TEST Link Person" }];
  h.where = [];
});

describe("an old response linked only in intake", () => {
  beforeEach(() => {
    h.proposals = [{ sourceRef: "s1", companyId: "c1", contactId: "k1" }];
  });

  it("shows the intake item's company and contact on its page", async () => {
    const view = await getSubmission(CTX, ONE);
    expect(view.companyName).toBe("ZZ UX TEST Intake Co");
    expect(view.links.company).toEqual({ id: "c1", name: "ZZ UX TEST Intake Co", linked: true });
    expect(view.links.contact).toEqual({ id: "k1", name: "ZZ UX TEST Intake Person", linked: true });
  });

  it("shows the same company in the list", async () => {
    expect((await listSubmissions(CTX, { formId: "f1" })).rows[0]!.companyName).toBe("ZZ UX TEST Intake Co");
  });

  it("prefers the response's own link", async () => {
    h.row.companyId = "c2";
    expect((await getSubmission(CTX, ONE)).companyName).toBe("ZZ UX TEST Own Co");
    expect((await listSubmissions(CTX, { formId: "f1" })).rows[0]!.companyName).toBe("ZZ UX TEST Own Co");
  });

  it("shows nothing once the person removed the link", async () => {
    h.row.metadata = { removedLinks: { company: "c1" } };
    const view = await getSubmission(CTX, ONE);
    expect(view.links.company).toEqual({ id: null, name: null, linked: false });
    expect(view.links.contact.linked).toBe(true);
    expect((await listSubmissions(CTX, { formId: "f1" })).rows[0]!.companyName).toBeNull();
  });
});

describe("a removed link hides only the record that was removed", () => {
  it("shows the company linked in Intake afterwards, on the page and in the list", async () => {
    h.row.metadata = { removedLinks: { company: "c1" } };
    h.proposals = [{ sourceRef: "s1", companyId: "c2", contactId: null }];
    expect((await getSubmission(CTX, ONE)).links.company).toEqual({ id: "c2", name: "ZZ UX TEST Own Co", linked: true });
    expect((await listSubmissions(CTX, { formId: "f1" })).rows[0]!.companyName).toBe("ZZ UX TEST Own Co");
  });

  it("shows the contact linked in Intake afterwards", async () => {
    h.row.metadata = { removedLinks: { contact: "k1" } };
    h.proposals = [{ sourceRef: "s1", companyId: null, contactId: "k2" }];
    expect((await getSubmission(CTX, ONE)).links.contact.id).toBe("k2");
  });

  it("does not put the personal link's contact in place of a removed intake contact", async () => {
    h.row.metadata = { removedLinks: { contact: "k1" } };
    h.proposals = [{ sourceRef: "s1", companyId: null, contactId: "k1" }];
    h.formLinks = [{ submissionId: "s1", contactId: "k2" }];
    expect((await getSubmission(CTX, ONE)).links.contact.linked).toBe(false);
  });
});

describe("a response sent through a personal link", () => {
  beforeEach(() => {
    h.formLinks = [{ submissionId: "s1", contactId: "k2" }];
  });

  it("shows that contact", async () => {
    expect((await getSubmission(CTX, ONE)).links.contact.name).toBe("ZZ UX TEST Link Person");
  });

  it("skips an intake contact that was archived since", async () => {
    h.proposals = [{ sourceRef: "s1", companyId: null, contactId: "gone" }];
    expect((await getSubmission(CTX, ONE)).links.contact.id).toBe("k2");
  });
});

describe("without read on the record", () => {
  beforeEach(() => {
    h.perms = new Set();
    h.row.companyId = "c2";
    h.row.contactId = "k1";
  });

  it("says it is linked but gives neither id nor name", async () => {
    const view = await getSubmission(CTX, ONE);
    expect(view.companyName).toBeNull();
    expect(view.links.company).toEqual({ id: null, name: null, linked: true });
    expect(view.links.contact).toEqual({ id: null, name: null, linked: true });
  });

  it("hides the company name in the list, and does not search by it", async () => {
    const page = await listSubmissions(CTX, { formId: "f1", q: "Own" });
    // A flag, not wording in the name's place: the MCP tool returns these rows as data.
    expect(page.rows[0]).toMatchObject({ companyName: null, companyHidden: true, givenCompanyName: null });
    expect(JSON.stringify(h.where[0])).not.toContain('\\"Company\\"');
  });
});

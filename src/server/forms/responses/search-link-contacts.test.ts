import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";

const h = vi.hoisted(() => ({
  perms: new Set<string>(),
  rows: [] as unknown[],
  findMany: vi.fn(),
  emails: [] as unknown[],
}));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ contact: { findMany: h.findMany }, contactDetail: { findMany: async () => h.emails } }) }));
vi.mock("@/lib/permissions/has-permission", () => ({
  hasPermission: async (_ctx: unknown, resource: string, action: string) => h.perms.has(resource + ":" + action),
}));

import { LINK_CONTACT_LIMIT, searchLinkContacts } from "./search-link-contacts";

const PERSON: Ctx = { userId: "u1", workspaceId: "ws1", roleId: "r1", actor: "person", channel: "portal" };

beforeEach(() => {
  vi.clearAllMocks();
  h.perms = new Set(["contacts:read"]);
  h.rows = [{ id: "k1", fullName: "ZZ UX TEST Contact" }];
  h.emails = [{ contactId: "k1", value: "zz-ux-test@example.test", companyId: null }];
  h.findMany.mockImplementation(async () => h.rows);
});

describe("searchLinkContacts", () => {
  it("needs contacts:read", async () => {
    h.perms.clear();
    await expect(searchLinkContacts(PERSON, { query: "ZZ" })).rejects.toBeInstanceOf(PermissionError);
    expect(h.findMany).not.toHaveBeenCalled();
  });

  it("finds nothing for an empty text, without asking the database", async () => {
    expect(await searchLinkContacts(PERSON, { query: "   " })).toEqual([]);
    expect(h.findMany).not.toHaveBeenCalled();
  });

  it("returns at most 20 live contacts, with an email", async () => {
    const found = await searchLinkContacts(PERSON, { query: "ZZ" });
    expect(found).toEqual([{ id: "k1", name: "ZZ UX TEST Contact", email: "zz-ux-test@example.test" }]);
    const args = h.findMany.mock.calls[0]![0];
    expect(args.take).toBe(LINK_CONTACT_LIMIT);
    expect(LINK_CONTACT_LIMIT).toBe(20);
    expect(args.where.deletedAt).toBeNull();
  });

  it("matches the name or an email, ignoring case", async () => {
    await searchLinkContacts(PERSON, { query: "zz" });
    const where = h.findMany.mock.calls[0]![0].where;
    expect(where.OR[0]).toEqual({ fullName: { contains: "zz", mode: "insensitive" } });
    expect(where.OR[1].contactDetails.some).toMatchObject({ detailType: "EMAIL", deletedAt: null, value: { contains: "zz", mode: "insensitive" } });
  });

  it("gives no email when the contact has none", async () => {
    h.rows = [{ id: "k2", fullName: "ZZ UX TEST No Email" }];
    expect(await searchLinkContacts(PERSON, { query: "ZZ" })).toEqual([{ id: "k2", name: "ZZ UX TEST No Email", email: null }]);
  });
});

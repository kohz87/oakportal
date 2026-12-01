import { beforeEach, describe, expect, it, vi } from "vitest";

const findCompany = vi.fn();
const findContact = vi.fn();
const findTask = vi.fn();
const requirePermission = vi.fn();

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w" }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: (...args: unknown[]) => requirePermission(...args) }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    company: { findFirst: findCompany },
    contact: { findFirst: findContact },
    task: { findFirst: findTask },
  }),
}));

import { pageTitle } from "./page-title";

describe("pageTitle", () => {
  beforeEach(() => {
    findCompany.mockReset();
    findContact.mockReset();
    findTask.mockReset();
    requirePermission.mockReset().mockResolvedValue(undefined);
  });

  it("names the page after the company, contact or task", async () => {
    findCompany.mockResolvedValue({ name: "Kopi Lane Holdings Pte Ltd" });
    findContact.mockResolvedValue({ fullName: "Mei Ling Tan" });
    findTask.mockResolvedValue({ title: "File the annual return" });
    expect(await pageTitle("company", "c1")).toBe("Kopi Lane Holdings Pte Ltd · Oakportal");
    expect(await pageTitle("contact", "p1")).toBe("Mei Ling Tan · Oakportal");
    expect(await pageTitle("task", "t1")).toBe("File the annual return · Oakportal");
  });

  it("never names a record that is in the bin", async () => {
    findCompany.mockResolvedValue(null);
    findContact.mockResolvedValue(null);
    findTask.mockResolvedValue(null);
    await pageTitle("company", "c1");
    await pageTitle("contact", "p1");
    await pageTitle("task", "t1");
    expect(findCompany.mock.calls[0]?.[0].where).toEqual({ id: "c1", deletedAt: null });
    expect(findContact.mock.calls[0]?.[0].where).toEqual({ id: "p1", deletedAt: null });
    expect(findTask.mock.calls[0]?.[0].where).toEqual({ id: "t1", deletedAt: null });
  });

  it("cuts a very long name", async () => {
    findTask.mockResolvedValue({ title: "x".repeat(200) });
    const title = await pageTitle("task", "t1");
    expect(title.length).toBeLessThan(80);
    expect(title).toContain("…");
  });

  it("falls back to the plain page name when the record is missing or the person has no access", async () => {
    findCompany.mockResolvedValue(null);
    expect(await pageTitle("company", "gone")).toBe("Client page · Oakportal");
    requirePermission.mockRejectedValue(new Error("no access"));
    expect(await pageTitle("contact", "p1")).toBe("Contact · Oakportal");
    expect(await pageTitle("task", "t1")).toBe("Task · Oakportal");
  });
});

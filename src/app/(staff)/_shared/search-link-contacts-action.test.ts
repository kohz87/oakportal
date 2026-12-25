import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const search = vi.fn();
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: vi.fn() }));
vi.mock("@/server/forms/responses/search-link-contacts", () => ({ searchLinkContacts: (...args: unknown[]) => search(...args) }));

import { searchLinkContactsAction } from "./search-link-contacts-action";

beforeEach(() => {
  search.mockReset();
});

describe("searchLinkContactsAction", () => {
  it("returns the rows found", async () => {
    search.mockResolvedValue([{ id: "k1", name: "ZZ UX TEST Tan", email: null }]);
    expect(await searchLinkContactsAction("Tan")).toEqual({ ok: true, rows: [{ id: "k1", name: "ZZ UX TEST Tan", email: null }] });
  });

  it("says the search failed when the database does", async () => {
    search.mockRejectedValue(new Error("connection refused"));
    expect(await searchLinkContactsAction("Tan")).toEqual({ ok: false });
  });

  it("gives an empty list without permission", async () => {
    search.mockRejectedValue(new PermissionError());
    expect(await searchLinkContactsAction("Tan")).toEqual({ ok: true, rows: [] });
  });
});

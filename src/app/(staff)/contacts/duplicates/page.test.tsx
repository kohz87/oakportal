import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/contacts/list-duplicate-pairs", () => ({ listDuplicatePairs: async () => [] }));
vi.mock("./_components/DuplicatePairRow", () => ({ DuplicatePairRow: () => null }));

describe("Review duplicates page", () => {
  it("has a Contacts breadcrumb link", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toMatch(/<span class="crumb"[^>]*><a href="\/contacts">Contacts<\/a><\/span>/);
  });
});

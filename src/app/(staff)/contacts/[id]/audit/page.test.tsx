import fc from "fast-check";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ stored: 3, created: 0, asked: [] as { page: number; limit: number; sort?: { key: string; dir: string } }[], shown: [] as string[] }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ auditLog: { count: async () => state.created } }) }));
vi.mock("../../_data/load-contact-or-not-found", () => ({ loadContactOrNotFound: async () => ({ contact: { fullName: "ZZ UX TEST Contact", createdAt: new Date("2026-01-01T00:00:00Z") } }) }));
vi.mock("@/server/audit-history/count-audit-for-contact", () => ({ countAuditForContact: async () => state.stored }));
vi.mock("@/server/audit-history/list-audit-for-contact", () => ({
  // The real rows of the page asked for, 50 to a page.
  listAuditForContact: async (_ctx: unknown, input: { page: number; limit: number; sort?: { key: string; dir: string } }) => {
    state.asked.push(input);
    const from = (input.page - 1) * input.limit;
    return Array.from({ length: Math.max(0, Math.min(input.limit, state.stored - from)) }, (_, i) => ({ id: "r" + (from + i), at: new Date("2026-12-01T02:00:00Z"), action: "CONTACT_UPDATED", summary: "Changed", actorName: "ZZ", channel: "PORTAL" }));
  },
}));
vi.mock("../../_components/ContactAuditTable", () => ({
  ContactAuditTable: (props: { rows: { id: string }[] }) => {
    state.shown = props.rows.map((row) => row.id);
    return null;
  },
}));

const open = async (search: Record<string, string> = {}) => {
  state.asked.length = 0;
  const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "c1" }), searchParams: Promise.resolve(search) }));
  return html;
};

describe("contact audit history paging", () => {
  it("adds the 'added to Oakportal' line to the last page only", async () => {
    state.stored = 70;
    state.created = 0;
    await open({ page: "1" });
    expect(state.shown).toHaveLength(50);
    expect(state.shown.some((id) => id.startsWith("added-"))).toBe(false);
    await open({ page: "2" });
    expect(state.shown).toHaveLength(21);
    expect(state.shown.at(-1)).toBe("added-c1");
  });
  it("puts the line alone on a last page when the stored rows fill their pages exactly", async () => {
    state.stored = 50;
    state.created = 0;
    const html = await open({ page: "2" });
    expect(state.shown).toEqual(["added-c1"]);
    expect(html).toContain("51-51 of 51 history entries");
  });
  // Regression: sorted oldest first, the line that says how the history began stood at its end.
  it("puts the line first when sorted oldest first, and every row once across the pages, whatever the number of rows", async () => {
    state.created = 0;
    const stored = fc.oneof(fc.constantFrom(0, 1, 49, 50, 51, 99, 100), fc.integer({ min: 0, max: 230 }));
    await fc.assert(
      fc.asyncProperty(stored, async (count) => {
        state.stored = count;
        const pages: string[][] = [];
        for (let page = 1; page <= Math.ceil((count + 1) / 50); page += 1) {
          await open({ page: String(page), sort: "when", dir: "asc" });
          pages.push(state.shown);
        }
        expect(pages.flat()).toEqual(["added-c1", ...Array.from({ length: count }, (_, i) => "r" + i)]);
        expect(pages.every((shown) => shown.length <= 50)).toBe(true);
      }),
      { numRuns: 40 },
    );
  });
  it("adds nothing when the history has its own creation entry", async () => {
    state.stored = 50;
    state.created = 1;
    await open({ page: "2" });
    expect(state.asked[0]?.page).toBe(1);
    expect(state.shown).toHaveLength(50);
  });
  it("keeps the sort in the pager link and reads the last page for a page past the end", async () => {
    state.stored = 120;
    state.created = 1;
    const html = await open({ page: "99", sort: "actor", dir: "desc" });
    expect(state.asked[0]?.page).toBe(3);
    expect(html).toContain("101-120 of 120");
    expect(html).toContain("sort=actor&amp;dir=desc&amp;page=2");
    expect(state.asked[0]?.sort).toEqual({ key: "actor", dir: "desc" });
  });
});

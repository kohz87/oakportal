import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ formsRead: true, total: 1, asked: [] as { page: number; limit: number }[] }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async (_ctx: unknown, resource: string) => resource !== "forms" || state.formsRead }));
vi.mock("@/server/automations/get-automation", () => ({ getAutomation: async () => ({ name: "ZZ UX TEST" }) }));
vi.mock("@/server/automations/list-automation-runs", () => ({
  listAutomationRuns: async (_ctx: unknown, input: { page: number; limit: number }) => {
    state.asked.push(input);
    return [{ id: "run1", createdAt: new Date("2026-12-01T02:00:00Z"), causedBy: "ZZ UX TEST", formId: "f1", subjectId: "r1", outcome: { label: "Done", tone: "green" }, stepStatuses: [] }];
  },
}));
vi.mock("@/server/automations/count-automation-runs", () => ({ countAutomationRuns: async () => state.total }));

const render = async (formsRead: boolean, search: Record<string, string> = {}) => {
  state.formsRead = formsRead;
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "a1" }), searchParams: Promise.resolve(search) }));
};

describe("run history page", () => {
  it("links the response for a member who can read forms", async () => {
    expect(await render(true)).toContain('href="/documents/forms/f1/responses/r1"');
  });

  it("does not link it without forms:read", async () => {
    const html = await render(false);
    expect(html).toContain("ZZ UX TEST");
    expect(html).not.toContain("/responses/");
  });

  it("asks for the page in the address, 50 to a page, and keeps the outcome in the pager link", async () => {
    state.total = 120;
    state.asked.length = 0;
    const html = await render(true, { page: "2", outcome: "done" });
    expect(state.asked).toEqual([expect.objectContaining({ page: 2, limit: 50 })]);
    expect(html).toContain("51-100 of 120 runs");
    expect(html).toContain("/automations/a1/runs?outcome=done&amp;page=3");
  });

  it("reads the last page for a page past the end", async () => {
    state.total = 120;
    state.asked.length = 0;
    await render(true, { page: "99" });
    expect(state.asked[0]?.page).toBe(3);
    state.total = 1;
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/save-director-fees-action", () => ({ saveDirectorFeesAction: vi.fn() }));
vi.mock("../actions/remove-director-fees-action", () => ({ removeDirectorFeesAction: vi.fn() }));
vi.mock("@/server/companies/list-director-fees", () => ({ listDirectorFees: async () => [{ id: "f1", financialYearEnd: "2025-12-31", amountCents: "2400000", currency: "SGD" }] }));

import type { Ctx } from "@/lib/ctx/types";
import { DirectorFeesCard } from "./DirectorFeesCard";

describe("DirectorFeesCard", () => {
  it("shows each year's total, with the actions only for a person who may update the company", async () => {
    const reader = renderToStaticMarkup(await DirectorFeesCard({ companyId: "c1", ctx: {} as Ctx }));
    expect(reader).toContain("31 Dec 2025");
    expect(reader).toContain("S$24,000.00");
    expect(reader).not.toMatch(/Add fees|>Edit<|>Remove</);
    const editor = renderToStaticMarkup(await DirectorFeesCard({ companyId: "c1", ctx: {} as Ctx, canEdit: true }));
    expect(editor).toContain("Add fees");
    expect(editor).toContain('aria-label="Edit the directors&#x27; fees for 31 Dec 2025"');
    expect(editor).toContain('aria-label="Remove the directors&#x27; fees for 31 Dec 2025"');
  });
});

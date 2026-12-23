import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const busy = vi.hoisted(() => ({ now: 0, most: 0 }));
const COMPANIES = Array.from({ length: 25 }, (_, index) => "ZZ-CO-" + index);
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("../sections/resolve-wizard-answers", () => ({ resolveWizardAnswers: async (_: unknown, { companyIds }: { companyIds: string[] }) => ({ templates: [], questions: [], companies: companyIds.map((id) => ({ id, answers: {} })) }) }));
vi.mock("./load-record-reader", () => ({
  loadRecordReader: async (_: unknown, companyId: string) => {
    busy.now += 1;
    busy.most = Math.max(busy.most, busy.now);
    await new Promise((done) => setTimeout(done, 1));
    busy.now -= 1;
    return { plain: () => ({ company: { uen: companyId === "ZZ-CO-7" ? "" : "ZZ" } }), word: {} };
  },
}));

import { loadConfigureDetails } from "./load-configure-details";

describe("loadConfigureDetails", () => {
  beforeEach(() => Object.assign(busy, { now: 0, most: 0 }));

  // Regression: 25 companies were read one after another.
  it("reads several companies at once, but not all, and keeps each company's own result", async () => {
    const found = await loadConfigureDetails({} as Ctx, { templateIds: ["ZZ-T"], companyIds: COMPANIES, documents: COMPANIES.map((companyId) => ({ companyId, keys: ["company.uen"] })) });
    expect(busy.most).toBe(5);
    expect(Object.keys(found)).toEqual(COMPANIES);
    expect(COMPANIES.filter((id) => found[id]!.missing.length > 0)).toEqual(["ZZ-CO-7"]);
  });
});

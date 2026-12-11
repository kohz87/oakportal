import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { loadScopePartials } from "../_lib/load-scope-partials";
import { VariantRow } from "./VariantRow";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/billing/fee-templates/list-fee-templates", () => ({ listFeeTemplates: async () => [] }));
vi.mock("../_lib/load-scope-partials", () => ({ loadScopePartials: vi.fn() }));
vi.mock("./VariantFormDialog", () => ({ VariantFormDialog: () => null }));
vi.mock("./VariantRulesDialog", () => ({ VariantRulesDialog: () => null }));
vi.mock("./FeeTemplateDialog", () => ({ FeeTemplateDialog: () => null }));
vi.mock("./ArchiveButton", () => ({ ArchiveButton: () => null }));
vi.mock("../actions/archive-variant-action", () => ({ archiveVariantAction: vi.fn() }));

const variant = {
  id: "v1",
  familyId: "f1",
  code: "CS",
  name: "Corporate secretarial",
  version: 1,
  description: null,
  serviceCadence: "ANNUALLY",
  customCadenceLabel: null,
  displayOrder: 0,
  monitoringProfiles: [],
  sowPartialId: "p1",
  ruleLinks: [],
} as never;

describe("VariantRow Edit wording link", () => {
  // Renders the row with the given scope partial, and returns the markup.
  async function rowWith(partial: { archived: boolean }, sowPartialId: string | null = "p1") {
    vi.mocked(loadScopePartials).mockResolvedValue([
      { id: "p1", name: "cs-scope", displayName: "Corporate secretarial scope of work", ...partial },
    ] as never);
    const row = await VariantRow({ variant: { ...(variant as object), sowPartialId } as never, rules: [] });
    return renderToStaticMarkup(row);
  }

  it("opens the scope of work for the variant's partial", async () => {
    expect(await rowWith({ archived: false })).toContain('href="/setup/partials/p1"');
  });

  it("goes to the partials list when the partial is archived", async () => {
    expect(await rowWith({ archived: true })).toContain('href="/setup/partials"');
  });

  it("goes to the partials list when the variant has no scope of work", async () => {
    expect(await rowWith({ archived: false }, null)).toContain('href="/setup/partials"');
  });
});

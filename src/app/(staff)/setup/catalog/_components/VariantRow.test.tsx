import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { loadScopePartials } from "../_lib/load-scope-partials";
import { loadWordScopes } from "../_lib/load-word-scopes";
import { VariantRow } from "./VariantRow";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/billing/fee-templates/list-fee-templates", () => ({ listFeeTemplates: async () => [] }));
vi.mock("../_lib/load-scope-partials", () => ({ loadScopePartials: vi.fn() }));
vi.mock("../_lib/load-word-scopes", () => ({ loadWordScopes: vi.fn(async () => ({ scopes: new Map(), canConvert: true })) }));
vi.mock("../../_components/ConvertSectionButton", async () => {
  const { createElement } = await import("react");
  return { ConvertSectionButton: () => createElement("button", null, "Convert") };
});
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

  it("opens the scope of work of the variant", async () => {
    expect(await rowWith({ archived: false })).toContain('href="/setup/sections/p1"');
  });

  it("goes to the sections list when the section is archived", async () => {
    expect(await rowWith({ archived: true })).toContain('href="/setup/sections"');
  });

  it("goes to the sections list when the variant has no scope of work", async () => {
    expect(await rowWith({ archived: false }, null)).toContain('href="/setup/sections"');
  });

  const word = (problem: string | null, canConvert = true, tryAgain = false) => vi.mocked(loadWordScopes).mockResolvedValueOnce({ scopes: new Map([["p1", { id: "p1", version: 2, problem, tryAgain, changes: [] }]]), canConvert });

  it("offers Convert beside a scope of work that is still a Word file", async () => {
    word(null);
    const html = await rowWith({ archived: false });
    expect(html).toContain("The scope is still a Word file.");
    expect(html).toContain("<button>Convert</button>");
    expect(html).not.toContain("Edit wording");
  });

  it("says why instead when it can't be converted, and leaves Convert out for a person who may not", async () => {
    word("Its Word file has not been brought over from Oakcloud.");
    const html = await rowWith({ archived: false });
    expect(html).toContain("Its Word file has not been brought over from Oakcloud. Open it to write the wording again.");
    expect(html).not.toContain("<button>");
    word(null, false);
    expect(await rowWith({ archived: false })).not.toContain("<button>");
  });

  it("does not ask for the wording to be written again when its file only can't be read just now", async () => {
    word("ZZ Try again in a moment.", true, true);
    const html = await rowWith({ archived: false });
    expect(html).toContain("ZZ Try again in a moment.</span>");
    expect(html).not.toMatch(/write the wording again|<button>/);
  });
});

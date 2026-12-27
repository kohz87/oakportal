import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/agreements/load-agreement", () => ({
  loadAgreement: async () => ({
    id: "a1", status: "EFFECTIVE", primaryCompanyId: "c1", primaryCompanyName: "Kopi Lane Holdings Pte Ltd",
    documentTitle: "Engagement letter", generatedDocumentId: "d1",
  }),
}));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/generation/agreement/list-agreement-documents", () => ({ listAgreementDocuments: async () => [] }));
vi.mock("@/server/agreements/list-scope-problems", () => ({ listScopeProblems: async () => [] }));
vi.mock("@/server/agreements/list-returned-scopes", () => ({ listReturnedScopes: async () => [] }));
vi.mock("@/server/agreements/load-agreement-envelope", () => ({ loadAgreementEnvelope: async () => null }));
vi.mock("@/server/agreements/load-who-signs-agreement", () => ({ loadWhoSignsAgreement: async () => ({ representatives: [], signers: [] }) }));
vi.mock("@/server/agreements/load-replace-choices", () => ({ loadReplaceChoices: async () => null }));
vi.mock("./_components/AgreementActivationCard", () => ({ AgreementActivationCard: () => null }));
vi.mock("./_components/AgreementDraftEditor", () => ({ AgreementDraftEditor: () => null }));
vi.mock("./_components/AgreementItemsCard", () => ({ AgreementItemsCard: () => null }));
vi.mock("./_components/AgreementLetterCard", () => ({ AgreementLetterCard: () => null }));
vi.mock("./_components/AgreementSigningCard", () => ({ AgreementSigningCard: () => null }));
vi.mock("./_components/AgreementSummaryCard", () => ({ AgreementSummaryCard: () => null }));
vi.mock("./_components/ScopeProblemsCard", () => ({ ScopeProblemsCard: () => null }));
const { default: Page } = await import("./page");

describe("agreement page breadcrumb", () => {
  it("links the company to its Billing tab, where its agreements and fees are", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "a1" }) }));
    expect(html).toContain('href="/companies/c1?tab=billing&amp;more=1#billing-fees"');
    expect(html).toContain("Kopi Lane Holdings Pte Ltd");
  });
});

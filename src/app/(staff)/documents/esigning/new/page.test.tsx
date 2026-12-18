import { describe, expect, it, vi } from "vitest";

const scope = vi.hoisted(() => ({ companyId: undefined as string | undefined }));

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./_data/load-document-pickers", () => ({ loadDocumentPickers: async () => ({}) }));
vi.mock("./_data/load-prefill-documents", () => ({ loadPrefillDocuments: async () => ({ vault: [], generated: [] }) }));
vi.mock("./_data/load-prefill-company", () => ({ loadPrefillCompany: async (_ctx: unknown, id: string | undefined) => (id ? { id, name: id } : null) }));
vi.mock("../../../_shared/read-company-scope", () => ({ readCompanyScope: async () => scope.companyId }));
vi.mock("./_lib/find-prefill", () => ({ findPrefill: () => null }));
vi.mock("./_lib/prefill-blocked-reason", () => ({ prefillBlockedReason: () => null }));
vi.mock("./_data/load-envelope-view", () => ({ loadEnvelopeView: async () => ({ status: "DRAFT" }) }));
vi.mock("./_lib/to-wizard-state", () => ({ toWizardState: () => ({}) }));
vi.mock("./_components/NewEnvelopeWizard", () => ({ NewEnvelopeWizard: () => null }));

import Page from "./page";

describe("New envelope page", () => {
  it("keeps an in-portal back address", async () => {
    const el = await Page({ searchParams: Promise.resolve({ back: "/companies/c1?tab=signing" }) });
    expect(el.props.backHref).toBe("/companies/c1?tab=signing");
  });

  it("keeps the back address when resuming a draft", async () => {
    const el = await Page({ searchParams: Promise.resolve({ envelope: "e1", back: "/companies/c1?tab=signing" }) });
    expect(el.props.backHref).toBe("/companies/c1?tab=signing");
  });

  it.each([{ back: "https://evil.example" }, { back: "//evil.example" }, {}])(
    "falls back to the e-signing list for %j",
    async (query) => {
      const el = await Page({ searchParams: Promise.resolve(query) });
      expect(el.props.backHref).toBe("/documents/esigning");
    },
  );

  it.each([
    [{}, "top"],
    [{ company: "asked" }, "asked"],
    [{ doc: "d1" }, null],
    [{ generated: "g1" }, null],
  ])("starts %j with the company %s when one is picked in the top bar", async (query, expected) => {
    scope.companyId = "top";
    const el = await Page({ searchParams: Promise.resolve(query) });
    scope.companyId = undefined;
    expect(el.props.initial.companyId).toBe(expected);
  });
});

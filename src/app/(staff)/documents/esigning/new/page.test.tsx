import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./_data/load-document-pickers", () => ({ loadDocumentPickers: async () => ({}) }));
vi.mock("./_data/load-prefill-company", () => ({ loadPrefillCompany: async () => null }));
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
});

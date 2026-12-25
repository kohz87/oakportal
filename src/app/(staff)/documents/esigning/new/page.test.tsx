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
vi.mock("./_lib/to-wizard-state", () => ({ toWizardState: () => ({ step: 4 }) }));
vi.mock("./_data/load-open-places", () => ({ loadOpenPlaces: async () => ({ unsignedBlocks: false, guessed: true }) }));
vi.mock("./_data/load-place-notes", () => ({ loadPlaceNotes: async () => ({ placesWaiting: true, placesSuggested: false }) }));
vi.mock("./_lib/check-step", () => ({ checkStep: (_state: unknown, open: { guessed: boolean }) => (open.guessed ? 3 : 5) }));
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

  it("opens a draft where it was left, and one made ready elsewhere (?check=1) at the step that needs somebody", async () => {
    const step = async (query: Record<string, string>) => (await Page({ searchParams: Promise.resolve(query) })).props.initial.step;
    expect([await step({ envelope: "e1" }), await step({ envelope: "e1", check: "1" })]).toEqual([4, 3]);
  });

  it("tells a resumed draft what is noted of its places, also without ?check=1", async () => {
    for (const query of [{ envelope: "e1" }, { envelope: "e1", check: "1" }]) expect((await Page({ searchParams: Promise.resolve(query) })).props.initial).toMatchObject({ placesWaiting: true, placesSuggested: false });
  });
});

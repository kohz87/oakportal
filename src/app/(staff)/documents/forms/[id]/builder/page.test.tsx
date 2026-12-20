import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1", workspaceId: "ws1" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("@/server/connectors/find-connector-in-use", () => ({ findConnectorInUse: async () => ({ connector: null, needsDefault: false }) }));
vi.mock("@/server/forms/list-option-presets", () => ({ listOptionPresets: async () => [] }));
vi.mock("@/server/forms/resolve-preset-options", () => ({ resolvePresetOptions: async (_ctx: unknown, rows: unknown[]) => rows }));
vi.mock("@/server/forms/build-form-public-url", () => ({ buildFormPublicUrl: () => "https://example.test/f/made-up" }));
vi.mock("@/server/forms/get-form", () => ({
  getForm: async () => ({
    publicId: "made-up",
    title: "Kopi Lane intake",
    status: "DRAFT",
    tags: [],
    settings: null,
    fields: [{ id: "f1", key: "a", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, options: null, inputType: null, condition: { fieldKey: "b", operator: "equals", value: "x" } },
      { id: "f2", key: "c", label: "Colour", type: "DROPDOWN", isRequired: false, options: [{ label: "Red", value: "x" }, { label: "Blue", value: "x" }], inputType: null, condition: null },
    ],
  }),
}));
vi.mock("@/server/forms/list-submissions", () => ({ listSubmissions: async () => [] }));
vi.mock("@/server/forms/get-form-dropoff", () => ({ getFormDropoff: async () => null }));
vi.mock("./_components/BuilderResponsesPanel", () => ({ BuilderResponsesPanel: () => null }));
vi.mock("./_components/BuilderCanvas", () => ({ BuilderCanvas: () => null }));
vi.mock("./_components/PublishReadinessCard", () => ({ PublishReadinessCard: () => null }));
vi.mock("./_lib/load-builder-readiness", () => ({ loadBuilderReadiness: async () => ({ blockers: [], warnings: [] }) }));
vi.mock("@/server/forms/has-stored-answers", () => ({ hasStoredAnswers: async () => false }));
vi.mock("./_components/AddFieldButton", () => ({ AddFieldButton: () => null }));
vi.mock("./_components/AddRepeatSectionButton", () => ({ AddRepeatSectionButton: () => null }));
vi.mock("./_components/FormBehaviourCard", () => ({ FormBehaviourCard: () => null }));
vi.mock("../_components/FormStatusButton", () => ({ FormStatusButton: () => null }));
vi.mock("../../_components/FormTabNav", () => ({ FormTabNav: () => null }));

describe("form builder page", () => {
  it("warns on the form when a question has a condition Oakportal cannot check", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    expect(renderToStaticMarkup(page)).toContain("1 question on this form has a show or hide rule");
  });

  it("lists a question whose choices save the same answer, in plain words", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    expect(renderToStaticMarkup(page)).toContain("Colour: Two choices save the same answer");
  });

  it("has a Preview button that returns to the builder", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(page);
    expect(html).toContain("Preview");
    expect(html).toContain("/preview/form/form?back=%2Fdocuments%2Fforms%2Fform%2Fbuilder");
  });
});

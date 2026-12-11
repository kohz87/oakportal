import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1", workspaceId: "ws1" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => false }));
vi.mock("@/server/connectors/load-default-connector", () => ({ loadDefaultConnector: async () => null }));
vi.mock("@/server/forms/list-option-presets", () => ({ listOptionPresets: async () => [] }));
vi.mock("@/server/forms/build-form-public-url", () => ({ buildFormPublicUrl: () => "https://example.test/f/made-up" }));
vi.mock("@/server/forms/get-form", () => ({
  getForm: async () => ({
    publicId: "made-up",
    title: "Kopi Lane intake",
    status: "DRAFT",
    tags: [],
    settings: null,
    fields: [{ id: "f1", key: "a", label: "Dormant details", type: "SHORT_TEXT", isRequired: false, options: null, inputType: null, condition: { fieldKey: "b", operator: "equals", value: "x" } }],
  }),
}));
vi.mock("@/server/forms/list-submissions", () => ({ listSubmissions: async () => [] }));
vi.mock("@/server/forms/get-form-dropoff", () => ({ getFormDropoff: async () => null }));
vi.mock("./_components/BuilderResponsesPanel", () => ({ BuilderResponsesPanel: () => null }));
vi.mock("./_components/BuilderFieldList", () => ({ BuilderFieldList: () => null }));
vi.mock("./_components/AddFieldButton", () => ({ AddFieldButton: () => null }));
vi.mock("./_components/FormBehaviourCard", () => ({ FormBehaviourCard: () => null }));
vi.mock("../_components/FormStatusButton", () => ({ FormStatusButton: () => null }));
vi.mock("../../_components/FormTabNav", () => ({ FormTabNav: () => null }));

describe("form builder page", () => {
  it("warns on the form when a question has a condition Oakportal cannot apply", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    expect(renderToStaticMarkup(page)).toContain("1 question on this form has an imported condition");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1", workspaceId: "ws1" }) }));
vi.mock("../../_lib/load-form-preview", () => ({ loadFormPreview: async () => ({ status: "DRAFT", unsupportedConditionCount: 2, form: {} }) }));
vi.mock("../../_components/PreviewFormPages", () => ({ PreviewFormPages: () => null }));
vi.mock("@/components/public/PreviewBanner", () => ({ PreviewBanner: () => null }));

describe("form preview page", () => {
  it("says the form has conditions Oakportal cannot apply", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    expect(renderToStaticMarkup(page)).toContain("2 questions on this form have imported conditions");
  });
});

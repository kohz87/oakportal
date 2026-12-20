import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "u1", workspaceId: "ws1" }) }));
vi.mock("../../_lib/load-form-preview", () => ({ loadFormPreview: async () => ({ status: "DRAFT", unsupportedConditionCount: 2, optionProblemLines: ["Colour: Two choices save the same answer, so a client's pick can show as the other one."], form: {} }) }));
vi.mock("../../_components/PreviewFormPages", () => ({ PreviewFormPages: () => null }));
vi.mock("@/components/public/PreviewBanner", () => ({ PreviewBanner: () => null }));

describe("form preview page", () => {
  it("says the form has conditions Oakportal cannot check", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    expect(renderToStaticMarkup(page)).toContain("2 questions on this form have show or hide rules");
  });

  it("lists the choice problems in plain words", async () => {
    const page = await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) });
    expect(renderToStaticMarkup(page)).toContain("Colour: Two choices save the same answer");
  });

  it("narrows the stage to a phone width only when asked, and keeps Back in both links", async () => {
    const computer = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({}) }));
    expect(computer).not.toContain("pv-phone");
    const phone = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "form" }), searchParams: Promise.resolve({ view: "phone", back: "/documents/forms/form/builder" }) }));
    expect(phone).toContain("pv-stage pv-phone");
    expect(phone).toContain("back=%2Fdocuments%2Fforms%2Fform%2Fbuilder");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const mocks = vi.hoisted(() => ({ editable: vi.fn(), mayUpdate: true }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => mocks.mayUpdate }));
vi.mock("@/server/generation/get-editable-document", () => ({ getEditableDocument: mocks.editable }));
vi.mock("next/navigation", () => ({
  notFound: () => undefined,
  redirect: (href: string) => {
    throw new Error("to " + href);
  },
}));

async function render(status: string) {
  mocks.editable.mockResolvedValueOnce({ id: "g1", title: "ZZ UX TEST Letter", signed: false, status });
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "g1" }) }));
}

describe("the address a draft was edited at", () => {
  it("leads to the last step of Generate documents, or to the document for somebody who may only read", async () => {
    await expect(render("DRAFT")).rejects.toThrow("to /documents/generate?document=g1");
    mocks.mayUpdate = false;
    await expect(render("DRAFT")).rejects.toThrow("to /documents/generated/g1");
  });

  it("says how to get back to a draft for a document that is not one", async () => {
    expect(await render("ARCHIVED")).toContain("Unarchive it first");
    expect(await render("FINALIZED")).toContain("Unlock to edit");
  });
});

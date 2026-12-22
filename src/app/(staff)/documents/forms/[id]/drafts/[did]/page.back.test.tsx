import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/server/forms/get-draft", () => ({
  getDraft: async () => ({
    draft: { id: "d1", answers: {}, respondentName: "ZZ UX TEST Mei", respondentEmail: null, lastSavedAt: new Date("2026-12-01T02:00:00Z"), expiresAt: new Date("2027-01-01T00:00:00Z") },
    fields: [],
    progress: 40,
  }),
}));
vi.mock("@/server/forms/get-form", () => ({ getForm: async () => ({ title: "ZZ UX TEST form" }) }));
vi.mock("@/server/forms/get-draft-resume-url", () => ({ getDraftResumeUrl: async () => "https://example.test/resume" }));
vi.mock("@/server/forms/list-draft-uploads", () => ({ listDraftUploads: async () => [] }));
vi.mock("../../../_components/CopyLinkButton", () => ({ CopyLinkButton: () => null }));
vi.mock("./_components/DraftFilesCard", () => ({ DraftFilesCard: () => null }));
vi.mock("./_components/ExtendDraftButton", () => ({ ExtendDraftButton: () => null }));
vi.mock("./_components/DraftReminderButtons", () => ({ DraftReminderButtons: () => null }));
vi.mock("./_components/DeleteDraftButton", () => ({ DeleteDraftButton: () => null }));
vi.mock("./_components/DraftAnswersCard", () => ({ DraftAnswersCard: () => null }));
vi.mock("./_components/DraftProgressCard", () => ({ DraftProgressCard: () => null }));

// The Back button goes to the saved drafts of the form the draft belongs to.
describe("draft page Back button", () => {
  it("has a Back link to the form", async () => {
    const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "f1", did: "d1" }) }));
    expect(html).toContain('class="btn sm back-link" href="/documents/forms/f1?tab=drafts"');
  });
});

import { describe, expect, it, vi } from "vitest";

// The draft save and uploads are replaced by fakes, so the test checks what is asked of them.
const save = vi.fn();
const storeUpload = vi.fn();
vi.mock("@/server/forms/save-form-draft", () => ({ saveFormDraft: (...args: unknown[]) => save(...args) }));
vi.mock("@/server/forms/store-form-upload", () => ({ storeFormUpload: (...args: unknown[]) => storeUpload(...args) }));
vi.mock("./keep-typed-answers", () => ({ keepTypedAnswers: vi.fn(async () => undefined) }));

const { keepAnswersOnDraft } = await import("./keep-answers-on-draft");
const { ValidationError } = await import("@/lib/errors");

const ctx = { workspaceId: "w1" } as never;
const target = { publicId: "pub-1", workspaceId: "w1", formId: "f1" };
const form = new FormData();

describe("keepAnswersOnDraft", () => {
  it("passes onlyKeys through to the draft save, so other questions on the draft are not touched", async () => {
    save.mockResolvedValueOnce({ token: "tok", draftId: "d1" });
    const result = await keepAnswersOnDraft(ctx, form, target, {
      answers: { name: "Ann" }, fields: [], uploads: [], contactLinkId: null, notice: "invalid", onlyKeys: ["name"],
    });
    expect(save.mock.calls[0][1]).toMatchObject({ onlyKeys: ["name"], recovery: true });
    expect(result).toEqual({ token: "tok", draftId: "d1", bad: [] });
  });

  it("with onlyKeys, a wrong answer on this page leaves the other pages' answers on the draft", async () => {
    save
      .mockRejectedValueOnce(new ValidationError("bad", { email: ["Enter a valid email."] }))
      .mockResolvedValueOnce({ token: "tok2", draftId: "d2" });
    const fields = [{ key: "email", isIdNumber: false }] as never;
    const result = await keepAnswersOnDraft(ctx, form, target, {
      answers: { email: "nope" }, fields, uploads: [], contactLinkId: null, notice: "invalid", onlyKeys: ["email"],
    });
    expect(save.mock.calls[1][1]).toMatchObject({ answers: {}, onlyKeys: ["email"] });
    expect(result?.bad).toEqual(["email"]);
  });

  it("returns null when even the valid answers cannot be saved", async () => {
    save.mockRejectedValueOnce(new Error("database down"));
    const result = await keepAnswersOnDraft(ctx, form, target, { answers: {}, fields: [], uploads: [], contactLinkId: null, notice: "invalid" });
    expect(result).toBeNull();
  });

  it("marks a rejected file's key as bad", async () => {
    save.mockResolvedValueOnce({ token: "t", draftId: "d" });
    const result = await keepAnswersOnDraft(ctx, form, target, { answers: {}, fields: [], uploads: [], contactLinkId: null, notice: "invalid", rejectedKeys: ["cv"] });
    expect(result?.bad).toEqual(["cv"]);
  });
});

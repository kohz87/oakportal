import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/lib/errors";
import { saveSectionAction, type SaveSectionInput } from "./save-section-action";

const mocks = vi.hoisted(() => ({ updatePartial: vi.fn(), savePartialDraft: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/templates/update-partial", () => ({ updatePartial: mocks.updatePartial }));
vi.mock("@/server/templates/save-partial-draft", () => ({ savePartialDraft: mocks.savePartialDraft }));

describe("saveSectionAction passes the version on screen to the service", () => {
  const settings = { use: "off", numbered: true, numberStop: false, pageBreakBefore: false, repeat: null, posts: null } as const;
  const values = { name: "scope", label: "Scope", category: "AGREEMENT", description: "", header: null, settings, contentJson: "" };
  const save = (intent: "draft" | "publish", seen: unknown) => saveSectionAction({ id: "p1", intent, values, seen } as SaveSectionInput);

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updatePartial.mockResolvedValue({ kind: "done", value: { version: 5 } });
    mocks.savePartialDraft.mockResolvedValue({ updatedAt: new Date("2026-12-12T03:00:00.000Z") });
  });

  it("publishes with the version and draft time on screen, and answers the new ones", async () => {
    const seen = { version: 4, draftSavedAt: "2026-12-12T01:00:00.000Z" };
    const result = await save("publish", seen);
    expect(mocks.updatePartial.mock.calls[0]?.[3]).toEqual(seen);
    expect(mocks.updatePartial.mock.calls[0]?.[2]).toMatchObject({ displayName: "Scope", settings });
    expect(result.seen).toEqual({ version: 5, draftSavedAt: null });
  });

  it("keeps a draft without publishing it", async () => {
    const result = await save("draft", { version: 4, draftSavedAt: null });
    expect(mocks.updatePartial).not.toHaveBeenCalled();
    expect(result.seen).toEqual({ version: 4, draftSavedAt: "2026-12-12T03:00:00.000Z" });
  });

  it.each([undefined, {}, { version: "4", draftSavedAt: null }, { version: 0, draftSavedAt: null }])("refuses a page that does not say what it shows: %j", async (seen) => {
    const result = await save("publish", seen);
    expect(result).toMatchObject({ ok: false, error: "This page is out of date. Reload it and try again." });
    expect(mocks.updatePartial).not.toHaveBeenCalled();
  });

  it("answers the first refusal of the service in words", async () => {
    mocks.updatePartial.mockRejectedValue(new ValidationError("ZZ UX TEST refused"));
    expect(await save("publish", { version: 4, draftSavedAt: null })).toMatchObject({ ok: false, error: "ZZ UX TEST refused" });
  });
});

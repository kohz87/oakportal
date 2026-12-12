import { beforeEach, describe, expect, it, vi } from "vitest";
import { savePartialAction } from "./save-partial-action";

const mocks = vi.hoisted(() => ({ updatePartial: vi.fn(), savePartialDraft: vi.fn() }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ actor: "person" }) }));
vi.mock("@/server/templates/update-partial", () => ({ updatePartial: mocks.updatePartial }));
vi.mock("@/server/templates/save-partial-draft", () => ({ savePartialDraft: mocks.savePartialDraft }));

describe("savePartialAction passes the page's token to the service", () => {
  function form(fields: Record<string, string>) {
    const data = new FormData();
    for (const [key, value] of Object.entries({ id: "p1", name: "scope", displayName: "Scope", category: "AGREEMENT", description: "", contentJson: "", ...fields })) data.set(key, value);
    return data;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updatePartial.mockResolvedValue({ kind: "done", value: { version: 5 } });
    mocks.savePartialDraft.mockResolvedValue({ updatedAt: new Date("2026-12-12T03:00:00.000Z") });
  });

  it("publishes with the version and draft time the page loaded with", async () => {
    const result = await savePartialAction({}, form({ seenVersion: "4", seenDraftAt: "2026-12-12T01:00:00.000Z" }));
    expect(mocks.updatePartial.mock.calls[0]?.[3]).toEqual({ version: 4, draftSavedAt: "2026-12-12T01:00:00.000Z" });
    expect(result.seen).toEqual({ version: 5, draftSavedAt: null });
  });

  it("saves a draft with the token, turns an empty draft time into null, and returns the new draft time", async () => {
    const result = await savePartialAction({}, form({ intent: "draft", seenVersion: "4", seenDraftAt: "" }));
    expect(mocks.savePartialDraft.mock.calls[0]?.[3]).toEqual({ version: 4, draftSavedAt: null });
    expect(result.seen).toEqual({ version: 4, draftSavedAt: "2026-12-12T03:00:00.000Z" });
  });

  it.each([["", "missing"], ["x", "malformed"]])("refuses a %s version without calling the service (%s)", async (seenVersion) => {
    const result = await savePartialAction({}, form({ seenVersion }));
    expect(result.ok).toBe(false);
    expect(result.error).toContain("out of date");
    expect(mocks.updatePartial).not.toHaveBeenCalled();
    expect(mocks.savePartialDraft).not.toHaveBeenCalled();
  });
});
